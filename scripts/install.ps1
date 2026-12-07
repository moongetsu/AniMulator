$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$cepDir = Join-Path $env:APPDATA "Adobe\CEP\extensions"
$dest = Join-Path $cepDir "AniMulator"

if (-not (Test-Path $cepDir)) {
    New-Item -ItemType Directory -Path $cepDir -Force | Out-Null
}

if (Test-Path $dest) {
    Remove-Item -Recurse -Force $dest
}

New-Item -ItemType Directory -Path $dest -Force | Out-Null

foreach ($item in @("CSXS", "panel", "jsx", "assets", "version.json")) {
    $srcPath = Join-Path $repoRoot $item
    if (Test-Path $srcPath) {
        Copy-Item -Path $srcPath -Destination (Join-Path $dest $item) -Recurse -Force
    }
}

foreach ($ver in 9..16) {
    $regPath = "HKCU:\Software\Adobe\CSXS.$ver"
    if (-not (Test-Path $regPath)) {
        New-Item -Path $regPath -Force | Out-Null
    }
    Set-ItemProperty -Path $regPath -Name "PlayerDebugMode" -Value "1"
}

Write-Host "Installed AniMulator to $dest (CSXS.9..16 PlayerDebugMode=1)"
