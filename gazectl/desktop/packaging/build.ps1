# Build the Windows app: dist\gazectl\gazectl.exe, a portable zip, and (if Inno Setup 6
# is installed) a setup.exe.   Run from desktop\:   powershell -File packaging\build.ps1
$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)
$py = if (Test-Path .venv\Scripts\python.exe) { ".venv\Scripts\python.exe" } else { "python" }
& $py -m pip install -q -r requirements.txt pyinstaller
# Face model (Google MediaPipe, Apache-2.0): fetched once so the build can ship it.
& $py -c "from gazectl.tracker import ensure_model; print(ensure_model())"
& $py -m PyInstaller --noconfirm --clean packaging\gazectl.spec
foreach ($f in "..\LICENSE", "..\THIRD_PARTY_NOTICES.md", "..\README.md") { if (Test-Path $f) { Copy-Item $f dist\gazectl\ } }
& dist\gazectl\gazectl.exe --selftest | Out-Host
if ($LASTEXITCODE -ne 0) { throw "selftest failed" }
$ver = (& $py -c "import gazectl; print(getattr(gazectl, '__version__', '0.0.0'))").Trim()
Compress-Archive -Force dist\gazectl "dist\gazectl-$ver-portable.zip"
# ISCC env var: an Inno Setup installed somewhere else (per-user, CI cache).
$iscc = if ($env:ISCC) { $env:ISCC } else { "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe" }
if (Test-Path $iscc) { & $iscc "/DAppVersion=$ver" packaging\gazectl.iss } else { Write-Host "Inno Setup 6 not found: skipped setup.exe (the portable zip works without installing)" }
