Add-Type -TypeDefinition '
  using System;
  using System.Text;
  using System.Runtime.InteropServices;
  public class WinRestore {
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
    [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);
    [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  }
' -ErrorAction SilentlyContinue
$pids = (Get-Process | Where-Object { $_.Name -like "*Soranix*" }).Id
[WinRestore]::EnumWindows({
  param($hWnd, $lParam)
  $wPid = 0
  [WinRestore]::GetWindowThreadProcessId($hWnd, [ref]$wPid) | Out-Null
  if ($pids -contains $wPid) {
    $cls = New-Object System.Text.StringBuilder 256
    [WinRestore]::GetClassName($hWnd, $cls, 256) | Out-Null
    if ($cls.ToString() -eq "Chrome_WidgetWin_1") {
      [WinRestore]::ShowWindowAsync($hWnd, 9) | Out-Null
      [WinRestore]::SetForegroundWindow($hWnd) | Out-Null
    }
  }
  return $true
}, [IntPtr]::Zero) | Out-Null