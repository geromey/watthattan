# Relie le Chrome de test aux vraies pédales de puissance et aux deux Zwift Play, puis affiche ce que l'extension reçoit.
# À lancer après cdp.ps1 -Open, manettes réveillées.
param([string]$Pedals='ASSIOMA*', [int]$Listen=15)
$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
$t=(Invoke-RestMethod 'http://127.0.0.1:9333/json/list') | ? { $_.type -eq 'page' -and $_.url -like '*bikenyc*' } | select -First 1
$ws=New-Object Net.WebSockets.ClientWebSocket; $ct=(New-Object Threading.CancellationTokenSource 170000).Token
$ws.ConnectAsync([Uri]$t.webSocketDebuggerUrl,$ct).Wait(); $buf=New-Object byte[] 262144
$script:n=0; $script:prompt=$null
function Send($m,$p){ $script:n++; $b=[Text.Encoding]::UTF8.GetBytes((@{id=$script:n;method=$m;params=$p}|ConvertTo-Json -Depth 6 -Compress)); $ws.SendAsync((New-Object ArraySegment[byte] (,$b)),'Text',$true,$ct).Wait(); $script:n }
function Recv { $ms=New-Object IO.MemoryStream; do { $r=$ws.ReceiveAsync((New-Object ArraySegment[byte] (,$buf)),$ct).Result; $ms.Write($buf,0,$r.Count) } until($r.EndOfMessage); $o=[Text.Encoding]::UTF8.GetString($ms.ToArray())|ConvertFrom-Json; if($o.method -eq 'DeviceAccess.deviceRequestPrompted'){ $script:prompt=$o.params }; $o }
function Eval($js){ $id=Send 'Runtime.evaluate' @{expression=$js;userGesture=$true;awaitPromise=$true;returnByValue=$true}; do { $o=Recv } until($o.id -eq $id); $o.result.result.value }
[void](Send 'DeviceAccess.enable' @{})
$used=@()
foreach($step in @(@('Puissance',$Pedals),@('Zwift Play','Zwift Play*'),@('Zwift Play','Zwift Play*'))){
  $script:prompt=$null; $chosen=$null
  [void](Eval "[...document.querySelectorAll('#watthattan button')].find(b=>b.textContent==='$($step[0])').click()")
  $end=(Get-Date).AddSeconds(20)
  while(-not $chosen -and (Get-Date) -lt $end){
    if($script:prompt){ $chosen=$script:prompt.devices | ? { $_.name -like $step[1] -and $used -notcontains $_.id } | select -First 1 }
    if(-not $chosen){ [void](Eval 'new Promise(r=>setTimeout(r,500))') } }
  if($chosen){ $used+=$chosen.id; "$($step[0]) : choisi $($chosen.name)"; [void](Send 'DeviceAccess.selectPrompt' @{id=$script:prompt.id;deviceId=$chosen.id}) }
  else { "$($step[0]) : aucun appareil"; if($script:prompt){ [void](Send 'DeviceAccess.cancelPrompt' @{id=$script:prompt.id}) } }
  [void](Eval 'new Promise(r=>setTimeout(r,6000))')
}
Eval "(async()=>{const W=window.__watthattan,seen=new Set(),press=W.press;W.press=(id)=>{seen.add(id);press(id)};let watts=0,left=0,right=0,brake=0;for(let i=0;i<$($Listen*20);i++){await new Promise(r=>setTimeout(r,50));watts=Math.max(watts,W.power.watts||0);left=Math.min(left,W.controllers.steer);right=Math.max(right,W.controllers.steer);brake=Math.max(brake,W.controllers.brake)}W.press=press;return JSON.stringify({pedales:W.power.name,liees:W.power.connected,recentes:W.power.fresh,watts,cadence:W.power.cadence,manettes:W.controllers.count,boutons:[...seen],gauche:left,droite:right,frein:brake,menu:document.getElementById('watthattan').innerText.split('\n').slice(-8)})})()"
