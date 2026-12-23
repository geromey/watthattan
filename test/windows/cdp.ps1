# Pilote le Chrome de test. -Open ouvre une adresse avec l'extension injectée, -Js exécute un fichier et affiche son résultat.
param([string]$Open,[string]$Js,[string]$Extension="$PSScriptRoot\watthattan.js")
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
$tab=(Invoke-RestMethod 'http://127.0.0.1:9333/json/list') | ? { $_.type -eq 'page' } | select -First 1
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
if($Open){
  [void](Call 'Page.enable' @{})
  [void](Call 'Page.addScriptToEvaluateOnNewDocument' @{source=[IO.File]::ReadAllText($Extension)})
  [void](Call 'Page.navigate' @{url=$Open})
  for($i=0;$i -lt 60;$i++){ Start-Sleep -Milliseconds 500; if((Run 'location.href + document.readyState') -like 'https://*complete'){ break } }
}
if($Js){ Run ([IO.File]::ReadAllText((Resolve-Path $Js).Path)) }
