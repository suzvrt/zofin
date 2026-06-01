param(
  [switch]$FailOnMatches
)

$ErrorActionPreference = 'Stop'

$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
Set-Location $RepoRoot

$pattern = '#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})\b|rgba?\(\s*(?:\d{1,3}%?\s*,\s*){2}\d{1,3}%?(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)'
$files = Get-ChildItem -Path $RepoRoot -Recurse -File -Include *.ts, *.tsx |
  Where-Object {
    $_.FullName -notmatch '\\node_modules\\' -and
    $_.FullName -notmatch '\\docs\\' -and
    $_.FullName -notmatch '\\build\\' -and
    $_.FullName -notmatch '\\.expo\\'
  }

Write-Host ''
Write-Host '==> Hardcoded colors count by file' -ForegroundColor Cyan
$counts = @()
$literals = @()
foreach ($file in $files) {
  $content = [System.IO.File]::ReadAllText($file.FullName)
  $colorMatches = [regex]::Matches($content, $pattern)
  if ($colorMatches.Count -gt 0) {
    $relative = Resolve-Path -Relative $file.FullName
    $counts += [PSCustomObject]@{
      File  = $relative
      Count = $colorMatches.Count
    }
    foreach ($m in $colorMatches) {
      $literals += $m.Value
    }
  }
}

$counts |
  Sort-Object Count -Descending |
  ForEach-Object {
    '{0,4}  {1}' -f $_.Count, $_.File
  }

Write-Host ''
Write-Host '==> Top repeated color literals' -ForegroundColor Cyan
$literals |
  Group-Object |
  Sort-Object Count -Descending |
  Select-Object -First 40 |
  ForEach-Object {
    '{0,4}  {1}' -f $_.Count, $_.Name
  }

if ($FailOnMatches -and $counts.Count -gt 0) {
  Write-Host ''
  Write-Host 'Hardcoded colors encontrados (modo fail habilitado).' -ForegroundColor Red
  exit 2
}

