# Closes the test Chrome and deletes its folder. The user's Chrome is left alone.
$ProgressPreference='SilentlyContinue'
Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | ? { $_.CommandLine -like '*watthattan-test\profile*' } | % { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep 2
Set-Location $env:TEMP
Remove-Item "$env:LOCALAPPDATA\Temp\watthattan-test\profile" -Recurse -Force -ErrorAction SilentlyContinue
if($args -contains 'all'){ Remove-Item "$env:LOCALAPPDATA\Temp\watthattan-test" -Recurse -Force; 'test folder present: ' + (Test-Path "$env:LOCALAPPDATA\Temp\watthattan-test") }
