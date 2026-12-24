# Drives the test Chrome. -Open opens an address with the extension injected, -Js runs a file and prints its result,
# -Click then clicks a menu button, given by its name, with the mouse, -Then runs a second file. -Shot saves a screenshot. -Page picks the window by its address. -Allow grants window management and downloads to this folder.
param([string]$Open,[string]$Js,[string]$Click,[string]$Then,[string]$Shot,[string]$Page='*',[switch]$Allow,[string]$Extension="$PSScriptRoot\extension")
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
$tab=(Invoke-RestMethod 'http://127.0.0.1:9333/json/list') | ? { $_.type -eq 'page' -and $_.url -like $Page } | select -First 1
$ws=New-Object Net.WebSockets.ClientWebSocket
$ct=(New-Object Threading.CancellationTokenSource 100000).Token
$ws.ConnectAsync([Uri]$tab.webSocketDebuggerUrl,$ct).Wait()
$buf=New-Object byte[] 262144
$script:id=0
function Call($method,$params){
  $script:id++
  $b=[Text.Encoding]::UTF8.GetBytes((@{id=$script:id;method=$method;params=$params}|ConvertTo-Json -Depth 6 -Compress))
  $ws.SendAsync((New-Object ArraySegment[byte] (,$b)),'Text',$true,$ct).Wait()
  while($true){
    $ms=New-Object IO.MemoryStream
    do { $r=$ws.ReceiveAsync((New-Object ArraySegment[byte] (,$buf)),$ct).Result; $ms.Write($buf,0,$r.Count) } until($r.EndOfMessage)
    $txt=[Text.Encoding]::UTF8.GetString($ms.ToArray())
    if($txt.StartsWith("{`"id`":$($script:id),")){ return ($txt | ConvertFrom-Json) }
  }
}
function Run($code){
  $r=Call 'Runtime.evaluate' @{expression=$code;awaitPromise=$true;returnByValue=$true;userGesture=$true}
  if($r.error){ throw $r.error.message }
  if($r.result.exceptionDetails){ throw $r.result.exceptionDetails.exception.description }
  $r.result.result.value
}
if($Allow){
  [void](Call 'Browser.grantPermissions' @{permissions=@('windowManagement')})
  [void](Call 'Browser.setDownloadBehavior' @{behavior='allow';downloadPath=$PSScriptRoot})
}
if($Open){
  $files=((Get-Content "$Extension\manifest.json" -Raw -Encoding UTF8 | ConvertFrom-Json).content_scripts | ? { $_.world -eq 'MAIN' -and $Open -like $_.matches[0] }).js
  $source=($files | % { [IO.File]::ReadAllText("$Extension\$_") }) -join "`n"
  [void](Call 'Page.enable' @{})
  [void](Call 'Page.addScriptToEvaluateOnNewDocument' @{source=$source})
  [void](Call 'Page.navigate' @{url=$Open})
  for($i=0;$i -lt 60;$i++){ Start-Sleep -Milliseconds 500; if((Run 'location.href + document.readyState') -like 'https://*complete'){ break } }
}
if($Js){ Run ([IO.File]::ReadAllText((Resolve-Path $Js).Path)) }
if($Click){
  $p=Run "(()=>{const r=[...document.querySelectorAll('#watthattan button')].find(b=>b.name==='$($Click.ToLower())').getBoundingClientRect();return JSON.stringify({x:r.x+r.width/2,y:r.y+r.height/2})})()" | ConvertFrom-Json
  foreach($t in 'mousePressed','mouseReleased'){ [void](Call 'Input.dispatchMouseEvent' @{type=$t;x=$p.x;y=$p.y;button='left';clickCount=1}) }
}
if($Then){ Run ([IO.File]::ReadAllText((Resolve-Path $Then).Path)) }
if($Shot){ [IO.File]::WriteAllBytes("$PSScriptRoot\$Shot",[Convert]::FromBase64String((Call 'Page.captureScreenshot' @{format='png'}).result.data)); $Shot }
