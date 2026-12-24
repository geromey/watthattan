# Installs or updates WattHattan on Windows, from PowerShell:
#   irm https://raw.githubusercontent.com/geromey/watthattan/main/install.ps1 | iex
# Downloads the project to %LOCALAPPDATA%\WattHattan\app, then runs tools\install_windows.ps1.
# Keep this file in plain ASCII without a byte order mark: "iex" would trip over it.
& {
  $ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'
  $root="$env:LOCALAPPDATA\WattHattan"; $app="$root\app"; $new="$root\new"; $zip="$root\new.zip"
  if(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | ? { $_.CommandLine -like "*$root\chrome*" }){ throw 'Close the WattHattan window first.' }

  'Downloading WattHattan...'
  [void](New-Item -ItemType Directory -Force $root)
  if(Test-Path $new){ Remove-Item $new -Recurse -Force }
  Invoke-WebRequest 'https://github.com/geromey/watthattan/archive/refs/heads/main.zip' -OutFile $zip -UseBasicParsing
  Expand-Archive $zip $new
  Remove-Item $zip
  if(-not (Test-Path "$new\watthattan-main\extension\manifest.json")){ throw 'The download is incomplete.' }
  if(Test-Path $app){ Remove-Item $app -Recurse -Force } # the previous version goes only once the new one is ready
  Move-Item "$new\watthattan-main" $app
  Remove-Item $new

  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$app\tools\install_windows.ps1"
  if($LASTEXITCODE){ throw 'WattHattan was not installed: see the message above.' }
}
