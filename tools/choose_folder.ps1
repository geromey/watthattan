# Called by install_windows.ps1, in the desktop session: fills in the dedicated Chrome's "select a folder" dialog.
param([string]$Folder,[string]$Log)
$ErrorActionPreference='Stop'
try {
  Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
  Add-Type -Namespace WattHattan -Name Native -MemberDefinition @'
[DllImport("user32.dll")] public static extern IntPtr GetDlgItem(IntPtr dialog, int id);
[DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr SendMessage(IntPtr window, uint message, IntPtr w, string text);
[DllImport("user32.dll")] public static extern bool PostMessage(IntPtr window, uint message, IntPtr w, IntPtr l);
'@
  $ui=[Windows.Automation.AutomationElement]; $scope=[Windows.Automation.TreeScope]
  $mine=@(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | ? { $_.CommandLine -like '*WattHattan\chrome*' } | % { [int]$_.ProcessId })
  $isDialog=New-Object Windows.Automation.PropertyCondition ($ui::ClassNameProperty,'#32770')
  $dialog=$null
  for($i=0;$i -lt 40 -and -not $dialog;$i++){
    Start-Sleep -Milliseconds 300
    $dialog=$ui::RootElement.FindAll($scope::Children,[Windows.Automation.Condition]::TrueCondition) |
      ? { $mine -contains $_.Current.ProcessId } | % { $_.FindFirst($scope::Subtree,$isDialog) } | select -First 1
  }
  if(-not $dialog){ throw 'dialog not found' }
  Start-Sleep -Milliseconds 700
  $window=[IntPtr]$dialog.Current.NativeWindowHandle
  $field=[WattHattan.Native]::GetDlgItem($window,1152)  # "Folder" field
  $button=[WattHattan.Native]::GetDlgItem($window,1)    # "Select Folder" button
  if($field -eq [IntPtr]::Zero -or $button -eq [IntPtr]::Zero){ throw 'dialog fields not found' }
  [void][WattHattan.Native]::SendMessage($field,0x000C,[IntPtr]::Zero,$Folder)              # WM_SETTEXT
  Start-Sleep -Milliseconds 300
  [void][WattHattan.Native]::PostMessage($button,0x00F5,[IntPtr]::Zero,[IntPtr]::Zero)      # BM_CLICK
  'folder selected' | Set-Content $Log -Encoding UTF8
} catch { "failed: $_" | Set-Content $Log -Encoding UTF8 }
