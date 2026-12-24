# Installs WattHattan on Windows: dedicated Chrome, extension loaded, fast graphics card and Desktop shortcut.
# Uses a separate Chrome profile: your usual Chrome is neither closed nor changed.
# Run it again after moving the folder. Simply updating the files does not require it.
$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
$extension=(Resolve-Path "$PSScriptRoot\..\extension").Path
$profile_dir="$env:LOCALAPPDATA\WattHattan\chrome"
$chrome=$env:ProgramFiles,${env:ProgramFiles(x86)},$env:LOCALAPPDATA | % { "$_\Google\Chrome\Application\chrome.exe" } | ? { Test-Path $_ } | select -First 1
if(-not $chrome){ throw 'Google Chrome is missing. Install it from https://www.google.com/chrome/ then try again.' }
$game='https://bikenyc.netlify.app/' # for the last check
$common="--user-data-dir=`"$profile_dir`" --force_high_performance_gpu --no-first-run --no-default-browser-check"
$port=9334

function Mine { Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | ? { $_.CommandLine -like "*$profile_dir*" } }
$admin=([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
$direct=(Get-Process -Id $PID).SessionId -ne 0 -and -not $admin # ordinary PowerShell window
function Start-OnDesktop($program,$arguments){
  if($direct){ Start-Process $program $arguments; Start-Sleep 3; return }
  # Scheduled task: opens the window on the desktop even from SSH, and without administrator rights.
  $p=New-ScheduledTaskPrincipal -UserId "$env:COMPUTERNAME\$env:USERNAME" -LogonType Interactive -RunLevel Limited
  Register-ScheduledTask -TaskName 'watthattan-install' -Action (New-ScheduledTaskAction -Execute $program -Argument $arguments) -Principal $p -Force | Out-Null
  try { Start-ScheduledTask -TaskName 'watthattan-install'; Start-Sleep 3 } finally { Unregister-ScheduledTask -TaskName 'watthattan-install' -Confirm:$false }
}
function Open-Chrome($arguments){
  Start-OnDesktop $chrome $arguments
  for($i=0;$i -lt 20;$i++){ try { return Invoke-RestMethod "http://127.0.0.1:$port/json/version" -TimeoutSec 2 } catch { Start-Sleep 1 } }
  throw 'Dedicated Chrome unreachable'
}
function Connect($address){ $ws=New-Object Net.WebSockets.ClientWebSocket; $ws.ConnectAsync([Uri]$address,[Threading.CancellationToken]::None).Wait(); $ws }
$script:id=0
function Call($ws,$method,$params){
  $script:id++; $ct=(New-Object Threading.CancellationTokenSource 30000).Token; $buf=New-Object byte[] 65536
  $b=[Text.Encoding]::UTF8.GetBytes((@{id=$script:id;method=$method;params=$params}|ConvertTo-Json -Depth 6 -Compress))
  $ws.SendAsync((New-Object ArraySegment[byte] (,$b)),'Text',$true,$ct).Wait()
  while($true){
    $ms=New-Object IO.MemoryStream
    do { $r=$ws.ReceiveAsync((New-Object ArraySegment[byte] (,$buf)),$ct).GetAwaiter().GetResult(); if($r.MessageType -eq 'Close'){ throw 'Chrome closed the connection' }; $ms.Write($buf,0,$r.Count) } until($r.EndOfMessage)
    $o=[Text.Encoding]::UTF8.GetString($ms.ToArray())|ConvertFrom-Json
    if($o.id -eq $script:id){ if($o.error){ throw "${method}: $($o.error.message)" }; return $o.result }
  }
}
function Close-Chrome($address){ # Chrome closes without always replying
  try { [void](Call (Connect $address) 'Browser.close' @{}) } catch {}
  for($i=0;$i -lt 20 -and (Mine);$i++){ Start-Sleep -Milliseconds 500 }
  if(Mine){ throw 'The WattHattan window does not close.' }
}
function Page { (Invoke-RestMethod "http://127.0.0.1:$port/json/list") | ? { $_.type -eq 'page' } | select -First 1 }
function Eval($ws,$code){
  $r=Call $ws 'Runtime.evaluate' @{expression=$code;awaitPromise=$true;returnByValue=$true;userGesture=$true}
  if($r.exceptionDetails){ throw $r.exceptionDetails.exception.description }
  $r.result.value
}

if(Mine){ throw 'Close the WattHattan window first.' }
'Setting up. A Chrome window opens and closes twice: leave the mouse and keyboard alone until the end.'
$version=Open-Chrome "$common --remote-debugging-port=$port"
$tab=Connect (Invoke-RestMethod -Method Put "http://127.0.0.1:$port/json/new?chrome://extensions/").webSocketDebuggerUrl
Start-Sleep 2
# Same steps as by hand: developer mode, "Load unpacked", folder selection.
[void](Eval $tab "chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true}).then(()=>1)")
[void](Eval $tab "chrome.developerPrivate.loadUnpacked({failQuietly:true}).then(r=>window.loadResult=r??'ok',e=>window.loadResult=String(e)),1")
$log="$env:LOCALAPPDATA\WattHattan\choice.txt"
Start-OnDesktop 'powershell.exe' "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PSScriptRoot\choose_folder.ps1`" -Folder `"$extension`" -Log `"$log`""
for($i=0;$i -lt 40 -and -not (Test-Path $log);$i++){ Start-Sleep -Milliseconds 500 }
if(Test-Path $log){ Get-Content $log -Encoding UTF8; Remove-Item $log } else { throw 'no reply from choose_folder.ps1' }
Start-Sleep 2
# A copy loaded earlier from another folder would run alongside this one: turn it off.
$code='(async folder=>{const all=(await chrome.developerPrivate.getExtensionsInfo()).filter(x=>x.name==="WattHattan"),here=x=>x.path?.toLowerCase()===folder.toLowerCase();if(!all.some(here))return "";for(const x of all)if(!here(x)&&x.state==="ENABLED")await chrome.management.setEnabled(x.id,false);return all.filter(here).map(x=>x.id+" "+x.name+" "+x.version+" "+x.state)[0]})'
$installed=Eval $tab "$code($(ConvertTo-Json $extension))"
if(-not $installed){ throw "extension not loaded: $(Eval $tab 'JSON.stringify(window.loadResult)')" }
$key,$installed=$installed -split ' ',2
"extension: $installed"
$url="chrome-extension://$key/cities.html" # page to choose a city; the identifier comes from the folder's path
Close-Chrome $version.webSocketDebuggerUrl

# Fresh start, as with the shortcut: the extension must still be there.
$version=Open-Chrome "$common --remote-debugging-port=$port --app=$url"
$tab=Connect (Page).webSocketDebuggerUrl
$cities=Eval $tab '(async()=>{for(let i=0;i<20&&document.readyState!=="complete";i++)await new Promise(r=>setTimeout(r,200));return document.querySelectorAll("main a").length})()'
if($cities -ne 2){ throw 'the page to choose a city does not open' }
[void](Call $tab 'Page.navigate' @{url=$game}); Start-Sleep 2
$code='(async()=>{for(let i=0;i<50&&!document.getElementById("watthattan");i++)await new Promise(r=>setTimeout(r,300));const a=await navigator.gpu?.requestAdapter();return `menu: ${!!document.getElementById("watthattan")}, graphics: ${a?.info.vendor}, Bluetooth: ${await navigator.bluetooth?.getAvailability()}`})()'
Eval $tab $code
Close-Chrome $version.webSocketDebuggerUrl

$link=(New-Object -ComObject WScript.Shell).CreateShortcut("$([Environment]::GetFolderPath('Desktop'))\WattHattan.lnk")
$link.TargetPath=$chrome; $link.Arguments="$common --start-maximized --app=$url"; $link.Description='Ride through New York or London'; $link.Save()
"shortcut: " + $link.FullName
'Done. Open WattHattan from the Desktop.'
