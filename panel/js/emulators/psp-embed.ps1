param(
  [Parameter(Mandatory=$true)][int]$TargetPid,
  [int]$ParentPid = 0,
  [int]$X = 100,
  [int]$Y = 100,
  [int]$W = 560,
  [int]$H = 340
)

function Log-Msg([string]$m) {}
Log-Msg "START TargetPid=$TargetPid ParentPid=$ParentPid Rect=$X,$Y,$W,$H"

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing @"
using System;
using System.Runtime.InteropServices;
public class Win32Embed {
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  [DllImport("user32.dll")] public static extern int SetWindowRgn(IntPtr hWnd, IntPtr hRgn, bool bRedraw);
  [DllImport("gdi32.dll")] public static extern IntPtr CreateRectRgn(int nLeftRect, int nTopRect, int nRightRect, int nBottomRect);
  [DllImport("user32.dll")] public static extern bool SetMenu(IntPtr hWnd, IntPtr hMenu);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(System.Drawing.Point pt);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);
  [DllImport("kernel32.dll")] public static extern IntPtr OpenProcess(uint dwDesiredAccess, bool bInheritHandle, int dwProcessId);
  [DllImport("kernel32.dll")] public static extern bool CloseHandle(IntPtr hObject);
  [DllImport("ntdll.dll")] public static extern int NtSuspendProcess(IntPtr processHandle);
  [DllImport("ntdll.dll")] public static extern int NtResumeProcess(IntPtr processHandle);
  public const uint PROCESS_SUSPEND_RESUME = 0x0800;
  public static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);
  public const int GWL_STYLE = -16;
  public const int GWL_EXSTYLE = -20;
  public const int WS_CAPTION = 0x00C00000;
  public const int WS_THICKFRAME = 0x00040000;
  public const int WS_MINIMIZEBOX = 0x00020000;
  public const int WS_MAXIMIZEBOX = 0x00010000;
  public const int WS_SYSMENU = 0x00080000;
  public const int WS_EX_APPWINDOW = 0x00040000;
  public const int WS_EX_TOOLWINDOW = 0x00000080;
  public const uint SWP_FRAMECHANGED = 0x0020;
  public const uint SWP_SHOWWINDOW = 0x0040;
  public const uint SWP_NOACTIVATE = 0x0010;
  public const int SW_HIDE = 0;
  public const int SW_SHOWNA = 8;
  public const uint WM_CLOSE = 0x0010;
}
"@

$hwnd = [IntPtr]::Zero
for ($i = 0; $i -lt 80; $i++) {
  try {
    $p = Get-Process -Id $TargetPid -ErrorAction Stop
    if ($p.MainWindowHandle -ne [IntPtr]::Zero) {
      $hwnd = $p.MainWindowHandle
      break
    }
  } catch { exit 0 }
  Start-Sleep -Milliseconds 100
}

if ($hwnd -eq [IntPtr]::Zero) { exit 0 }

# Hide PPSSPP first so WindowFromPoint hits the AniMulator panel underneath
[Win32Embed]::ShowWindow($hwnd, [Win32Embed]::SW_HIDE) | Out-Null
$panelHwnd = [Win32Embed]::WindowFromPoint((New-Object System.Drawing.Point(([int]($X + $W / 2)), ([int]($Y + $H / 2)))))
if ($panelHwnd -eq $hwnd) { $panelHwnd = [IntPtr]::Zero }
Log-Msg "READY hwnd=$hwnd panelHwnd=$panelHwnd"

# Strip borders/menu + hide from Windows Taskbar
[Win32Embed]::SetMenu($hwnd, [IntPtr]::Zero) | Out-Null
$style = [Win32Embed]::GetWindowLong($hwnd, [Win32Embed]::GWL_STYLE)
$style = $style -band (-bnot ([Win32Embed]::WS_CAPTION -bor [Win32Embed]::WS_THICKFRAME -bor [Win32Embed]::WS_MINIMIZEBOX -bor [Win32Embed]::WS_MAXIMIZEBOX -bor [Win32Embed]::WS_SYSMENU))
[Win32Embed]::SetWindowLong($hwnd, [Win32Embed]::GWL_STYLE, $style) | Out-Null
$ex = [Win32Embed]::GetWindowLong($hwnd, [Win32Embed]::GWL_EXSTYLE)
$ex = ($ex -band (-bnot [Win32Embed]::WS_EX_APPWINDOW)) -bor [Win32Embed]::WS_EX_TOOLWINDOW
[Win32Embed]::SetWindowLong($hwnd, [Win32Embed]::GWL_EXSTYLE, $ex) | Out-Null
[Win32Embed]::SetWindowPos($hwnd, [Win32Embed]::HWND_TOPMOST, $X, $Y, $W, $H, [Win32Embed]::SWP_FRAMECHANGED -bor [Win32Embed]::SWP_SHOWWINDOW) | Out-Null
[Win32Embed]::SetWindowRgn($hwnd, [Win32Embed]::CreateRectRgn(0, 0, $W, $H), $true) | Out-Null

$isHidden = $false
$isSuspended = $false
$hProc = [Win32Embed]::OpenProcess([Win32Embed]::PROCESS_SUSPEND_RESUME, $false, $TargetPid)

function Send-Key([IntPtr]$h, [string]$keys) {
  [Win32Embed]::SetForegroundWindow($h) | Out-Null
  Start-Sleep -Milliseconds 30
  [System.Windows.Forms.SendKeys]::SendWait($keys)
}

function Update-Visibility([IntPtr]$h) {
  $fg = [Win32Embed]::GetForegroundWindow()
  [uint32]$fgPid = 0
  [Win32Embed]::GetWindowThreadProcessId($fg, [ref]$fgPid) | Out-Null
  $allow = $false
  if ($fgPid -gt 0) {
    try {
      $pn = (Get-Process -Id $fgPid -ErrorAction Stop).ProcessName
      if ($pn -like "AfterFX*" -or $pn -like "CEPHtmlEngine*" -or $pn -like "PPSSPP*" -or $pn -like "ruffle*") {
        $allow = $true
      }
    } catch {}
  }
  if ($allow -and $script:isHidden) {
    [Win32Embed]::ShowWindow($h, [Win32Embed]::SW_SHOWNA) | Out-Null
    $script:isHidden = $false
  } elseif (-not $allow -and -not $script:isHidden) {
    [Win32Embed]::ShowWindow($h, [Win32Embed]::SW_HIDE) | Out-Null
    $script:isHidden = $true
  }
}

# Truly non-blocking StreamReader(OpenStandardInput) loop with 1.5s heartbeat watchdog + ParentPid check
$stdinReader = [System.IO.StreamReader]::new([Console]::OpenStandardInput())
$lastHeartbeat = [DateTime]::UtcNow
$readTask = $stdinReader.ReadLineAsync()

while ($true) {
  if (-not [Win32Embed]::IsWindow($hwnd)) { Log-Msg "EXIT: hwnd gone"; break }
  if ($panelHwnd -ne [IntPtr]::Zero -and (-not [Win32Embed]::IsWindow($panelHwnd) -or -not [Win32Embed]::IsWindowVisible($panelHwnd))) { Log-Msg "EXIT: panelHwnd hidden/gone"; break }
  if ($ParentPid -gt 0) {
    if (-not (Get-Process -Id $ParentPid -ErrorAction SilentlyContinue)) { Log-Msg "EXIT: ParentPid gone"; break }
  }
  if (([DateTime]::UtcNow - $lastHeartbeat).TotalMilliseconds -gt 1500) { Log-Msg "EXIT: heartbeat timeout"; break }

  if ($readTask.Wait(200)) {
    $line = $readTask.Result
    if ($null -eq $line -or $line -eq "QUIT") { Log-Msg "EXIT: stdin=$line"; break }
    $lastHeartbeat = [DateTime]::UtcNow
    $readTask = $stdinReader.ReadLineAsync()

    if ($line -eq "PING") { if (-not $isSuspended) { Update-Visibility $hwnd }; continue }
    if ($line -eq "SAVE") { if (-not $isSuspended) { Send-Key $hwnd "{F2}" }; continue }
    if ($line -eq "LOAD") { if (-not $isSuspended) { Send-Key $hwnd "{F4}" }; continue }
    if ($line -eq "FF") { if (-not $isSuspended) { Send-Key $hwnd '`' }; continue }
    if ($line -eq "RESUME") {
      if ($hProc -ne [IntPtr]::Zero -and $isSuspended) {
        [Win32Embed]::NtResumeProcess($hProc) | Out-Null
        $isSuspended = $false
      }
      continue
    }
    if ($line -eq "PAUSE") {
      if ($hProc -ne [IntPtr]::Zero) {
        if (-not $isSuspended) {
          [Win32Embed]::NtSuspendProcess($hProc) | Out-Null
          $isSuspended = $true
        } else {
          [Win32Embed]::NtResumeProcess($hProc) | Out-Null
          $isSuspended = $false
        }
      }
      continue
    }
    $cleanLine = $line.Trim()
    if ($cleanLine.StartsWith("MOVE ")) { $cleanLine = $cleanLine.Substring(5).Trim() }
    $parts = $cleanLine.Split(" ")
    if ($parts.Length -eq 4 -and -not $isSuspended) {
      $nx = [int]$parts[0]; $ny = [int]$parts[1]; $nw = [int]$parts[2]; $nh = [int]$parts[3]
      [Win32Embed]::SetWindowPos($hwnd, [Win32Embed]::HWND_TOPMOST, $nx, $ny, $nw, $nh, [Win32Embed]::SWP_SHOWWINDOW -bor [Win32Embed]::SWP_NOACTIVATE) | Out-Null
      [Win32Embed]::SetWindowRgn($hwnd, [Win32Embed]::CreateRectRgn(0, 0, $nw, $nh), $true) | Out-Null
      Update-Visibility $hwnd
    }
  } else {
    if (-not $isSuspended) { Update-Visibility $hwnd }
  }
}

# Resume if suspended, quick-save (F2) only if visible, graceful WM_CLOSE, then guaranteed cleanup
if ($isSuspended -and $hProc -ne [IntPtr]::Zero) {
  [Win32Embed]::NtResumeProcess($hProc) | Out-Null
}
if ($hProc -ne [IntPtr]::Zero) {
  [Win32Embed]::CloseHandle($hProc) | Out-Null
}
if ([Win32Embed]::IsWindow($hwnd)) {
  $isPpsspp = $false
  try { $isPpsspp = ((Get-Process -Id $TargetPid -ErrorAction Stop).ProcessName -like "PPSSPP*") } catch {}
  if ($isPpsspp -and -not $isHidden) {
    Send-Key $hwnd "{F2}"
    Start-Sleep -Milliseconds 300
  }
  [Win32Embed]::PostMessage($hwnd, [Win32Embed]::WM_CLOSE, [IntPtr]::Zero, [IntPtr]::Zero) | Out-Null
  Start-Sleep -Milliseconds 1000
}
try { Stop-Process -Id $TargetPid -Force -ErrorAction SilentlyContinue } catch {}
