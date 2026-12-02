# Builds the zip to upload to the Chrome Web Store.
# Removes the development "key" (the store gives the extension its own ID)
# and, if given, puts in the OAuth Client ID made for the store's ID.
#
#   .\store\build-store-zip.ps1                       # first upload (to get the store ID)
#   .\store\build-store-zip.ps1 -ClientId "123-abc.apps.googleusercontent.com"
param([string]$ClientId = "")

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

$root = Split-Path -Parent $PSScriptRoot
$src  = (Resolve-Path (Join-Path $root "ext")).Path
$out  = Join-Path $PSScriptRoot "cookie-cloud-saves.zip"

# Edit the manifest as text so nothing else in it changes.
$manifest = [IO.File]::ReadAllText((Join-Path $src "manifest.json"))
$manifest = [regex]::Replace($manifest, '\s*"key":\s*"[^"]*",', '')
if ($ClientId) {
  $manifest = [regex]::Replace($manifest, '"client_id":\s*"[^"]*"', ('"client_id": "' + $ClientId + '"'))
}

if (Test-Path $out) { Remove-Item $out }
$zip = [IO.Compression.ZipFile]::Open($out, 'Create')
try {
  Get-ChildItem $src -Recurse -File | ForEach-Object {
    # forward slashes: the Web Store rejects zips with backslash paths
    $name = $_.FullName.Substring($src.Length + 1).Replace('\', '/')
    $entry = $zip.CreateEntry($name)
    $stream = $entry.Open()
    try {
      if ($name -eq 'manifest.json') { $bytes = (New-Object Text.UTF8Encoding $false).GetBytes($manifest) }
      else { $bytes = [IO.File]::ReadAllBytes($_.FullName) }
      $stream.Write($bytes, 0, $bytes.Length)
    } finally { $stream.Dispose() }
  }
} finally { $zip.Dispose() }

Write-Host "Built $out"
if (-not $ClientId) { Write-Host "No -ClientId given: Drive sign-in won't work in this build. Fine for the first upload." }
