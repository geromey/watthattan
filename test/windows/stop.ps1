# Ferme le Chrome de test et supprime son dossier. Le Chrome de l'utilisateur n'est pas touché.
$ProgressPreference='SilentlyContinue'
Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | ? { $_.CommandLine -like '*watthattan-test\profil*' } | % { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep 2
Set-Location $env:TEMP
Remove-Item "$env:LOCALAPPDATA\Temp\watthattan-test\profil" -Recurse -Force -ErrorAction SilentlyContinue
if($args -contains 'all'){ Remove-Item "$env:LOCALAPPDATA\Temp\watthattan-test" -Recurse -Force; 'dossier de test présent : ' + (Test-Path "$env:LOCALAPPDATA\Temp\watthattan-test") }
