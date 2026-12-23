# Ouvre un Chrome de test, à profil séparé, dans la session Windows de l'utilisateur.
$ErrorActionPreference='Stop'
$d="$env:LOCALAPPDATA\Temp\watthattan-test"
$exe='C:\Program Files\Google\Chrome\Application\chrome.exe'
$a="--user-data-dir=`"$d\profil`" --remote-debugging-port=9333 --no-first-run --no-default-browser-check --mute-audio --force_high_performance_gpu --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --window-size=1280,800 --new-window about:blank"
$act=New-ScheduledTaskAction -Execute $exe -Argument $a
$p=New-ScheduledTaskPrincipal -UserId "$env:COMPUTERNAME\$env:USERNAME" -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName 'watthattan-test' -Action $act -Principal $p | Out-Null
try { Start-ScheduledTask -TaskName 'watthattan-test'; Start-Sleep 3 } finally { Unregister-ScheduledTask -TaskName 'watthattan-test' -Confirm:$false }
for($i=0;$i -lt 20;$i++){ try { (Invoke-RestMethod 'http://127.0.0.1:9333/json/version' -TimeoutSec 2).Browser; exit 0 } catch { Start-Sleep 1 } }
throw 'Chrome de test injoignable'
