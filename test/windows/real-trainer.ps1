# Relie le Chrome de test au vrai Kickr, puis affiche ce que l'extension reçoit. À lancer après cdp.ps1 -Open.
$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
$t=(Invoke-RestMethod 'http://127.0.0.1:9333/json/list') | ? { $_.type -eq 'page' -and $_.url -like '*bikenyc*' } | select -First 1
$ws=New-Object Net.WebSockets.ClientWebSocket; $ct=(New-Object Threading.CancellationTokenSource 55000).Token
$ws.ConnectAsync([Uri]$t.webSocketDebuggerUrl,$ct).Wait(); $buf=New-Object byte[] 262144
function Send($id,$m,$p){ $b=[Text.Encoding]::UTF8.GetBytes((@{id=$id;method=$m;params=$p}|ConvertTo-Json -Depth 6 -Compress)); $ws.SendAsync((New-Object ArraySegment[byte] (,$b)),'Text',$true,$ct).Wait() }
function Recv { $ms=New-Object IO.MemoryStream; do { $r=$ws.ReceiveAsync((New-Object ArraySegment[byte] (,$buf)),$ct).Result; $ms.Write($buf,0,$r.Count) } until($r.EndOfMessage); [Text.Encoding]::UTF8.GetString($ms.ToArray()) }
Send 1 'DeviceAccess.enable' @{}
Send 2 'Runtime.evaluate' @{expression="[...document.querySelectorAll('#watthattan button')].find(b=>b.textContent==='Connecter').click()";userGesture=$true}
$end=(Get-Date).AddSeconds(25); $ok=$false
while(-not $ok -and (Get-Date) -lt $end){ $o=Recv|ConvertFrom-Json
  if($o.method -eq 'DeviceAccess.deviceRequestPrompted'){ foreach($d in $o.params.devices){ if($d.name -like 'KICKR BIKE SHIFT*'){ "vu par Chrome : $($d.name)"; Send 3 'DeviceAccess.selectPrompt' @{id=$o.params.id;deviceId=$d.id}; $ok=$true; break } } } elseif($o.error){ $o.error.message } }
if(-not $ok){ 'Kickr non propose' }
Send 4 'Runtime.evaluate' @{awaitPromise=$true;returnByValue=$true;expression="(async()=>{await new Promise(r=>setTimeout(r,14000));const k=window.__watthattan,s=k.state;return JSON.stringify({mode:s.mode,message:s.message,watts:s.watts,cadence:s.cadence,donneesIlYaMs:Math.round(performance.now()-s.dataAt),penteEnvoyee:s.sentGrade,panneau:document.getElementById('watthattan').innerText.split('\n').slice(0,3)})})()"}
do { $x=Recv } until($x.StartsWith('{"id":4,')); $x
