$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

Write-Host "[1/4] Generando app desempaquetada (electron-builder --win dir)..." -ForegroundColor Cyan
npm.cmd run build:dir
if ($LASTEXITCODE -ne 0) { throw "electron-builder dir fallo" }

$unpacked = Join-Path $PSScriptRoot "dist\win-unpacked"
$zipPath  = Join-Path $PSScriptRoot "dist\lumina-payload.zip"
$stubExe  = Join-Path $PSScriptRoot "dist\LUMINA-Installer-Stub.exe"
$finalExe = Join-Path $PSScriptRoot "dist\LUMINA-Setup.exe"

Write-Host "[2/4] Empaquetando payload comprimido..." -ForegroundColor Cyan
if (Test-Path $zipPath) { Remove-Item -Force $zipPath }
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($unpacked, $zipPath, [System.IO.Compression.CompressionLevel]::Optimal, $false)

Write-Host "[3/4] Compilando instalador nativo Negro Cristal WPF..." -ForegroundColor Cyan
$fx = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319"
& "$fx\csc.exe" /nologo /optimize+ /target:winexe `
  "/out:$stubExe" `
  "/win32icon:$PSScriptRoot\build\icon.ico" `
  "/resource:$PSScriptRoot\public\icon.png,icon.png" `
  "/r:$fx\WPF\PresentationFramework.dll" `
  "/r:$fx\WPF\PresentationCore.dll" `
  "/r:$fx\WPF\WindowsBase.dll" `
  "/r:$fx\System.Xaml.dll" `
  "/r:$fx\System.IO.Compression.dll" `
  "/r:$fx\System.IO.Compression.FileSystem.dll" `
  "/r:Microsoft.CSharp.dll" `
  "$PSScriptRoot\installer\LuminaInstaller.cs"
if ($LASTEXITCODE -ne 0) { throw "csc.exe fallo al compilar LuminaInstaller.cs" }

Write-Host "[4/4] Ensamblando instalador unico LUMINA-Setup.exe..." -ForegroundColor Cyan
if (Test-Path $finalExe) { Remove-Item -Force $finalExe }
$stubBytes = [System.IO.File]::ReadAllBytes($stubExe)
$zipLength = (Get-Item $zipPath).Length
$offset    = [int64]$stubBytes.Length

$outFs = [System.IO.File]::Open($finalExe, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write)
try {
  $outFs.Write($stubBytes, 0, $stubBytes.Length)
  $zipFs = [System.IO.File]::OpenRead($zipPath)
  try { $zipFs.CopyTo($outFs) } finally { $zipFs.Dispose() }

  # 32-byte footer: 16-byte ASCII magic + 8-byte offset + 8-byte length
  $magic = [System.Text.Encoding]::ASCII.GetBytes("LUMINA_PAYLOAD_1")
  $outFs.Write($magic, 0, 16)
  $offBytes = [System.BitConverter]::GetBytes($offset)
  $lenBytes = [System.BitConverter]::GetBytes([int64]$zipLength)
  $outFs.Write($offBytes, 0, 8)
  $outFs.Write($lenBytes, 0, 8)
} finally {
  $outFs.Dispose()
}

Remove-Item -Force $stubExe -ErrorAction SilentlyContinue
Remove-Item -Force $zipPath -ErrorAction SilentlyContinue

$f = Get-Item $finalExe
Write-Host ("`nLISTO! LUMINA-Setup.exe (" + [math]::Round($f.Length / 1MB, 2) + " MB) generado con exito.") -ForegroundColor Green
