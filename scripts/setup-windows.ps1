# Physics Anatomy: one-time setup on Windows.
# Run from the repository root:
#   powershell -ExecutionPolicy Bypass -File scripts\setup-windows.ps1
#
# It installs every dependency (bun install also turns on the pre-push guard in .githooks), runs
# every check, and tells you if a lockfile changed. It never commits. Safe to run again.

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$results = [ordered]@{}

function Step($name, [scriptblock]$action) {
  Write-Host ""
  Write-Host "== $name" -ForegroundColor Cyan
  $global:LASTEXITCODE = 0
  try {
    & $action
    if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) { throw "exit code $LASTEXITCODE" }
    $results[$name] = "ok"
    Write-Host "   ok" -ForegroundColor Green
  } catch {
    $results[$name] = "FAILED: $_"
    Write-Host "   failed: $_" -ForegroundColor Red
  }
  Set-Location $root
}

function Need($cmd, $hint) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
    Write-Host "Missing: $cmd. $hint" -ForegroundColor Yellow
    return $false
  }
  return $true
}

# 1. Tools
$ok = $true
$ok = (Need "git" "Install Git for Windows.") -and $ok
$ok = (Need "bun" "Install Bun: powershell -c `"irm bun.sh/install.ps1 | iex`"") -and $ok
if (-not (Get-Command uv -ErrorAction SilentlyContinue)) {
  Write-Host "uv is not installed. Installing it now..." -ForegroundColor Yellow
  powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
  $env:Path = "$env:USERPROFILE\.local\bin;$env:Path"
}
$ok = (Need "uv" "Open a new PowerShell window and run this script again.") -and $ok
if (-not $ok) { exit 1 }
git config --global --add safe.directory ($root -replace '\\', '/')
Write-Host ("bun " + (bun --version) + " | " + (uv --version) + " | " + (git --version))

# 2. TypeScript workspaces
Step "bun install" { bun install }
Step "typecheck, lint and tests (TypeScript)" { bun run check }

# 3. Physics validation
Step "validation: install" { Set-Location validation; uv sync }
Step "validation: tests" { Set-Location validation; uv run pytest }

# 4. Check the lockfiles. Nothing is committed here: main only changes through a pull request,
# and the pre-push hook (installed by bun install) refuses pushes to main.
Step "check lockfiles" {
  git diff --quiet -- bun.lock validation/uv.lock
  if ($LASTEXITCODE -ne 0) {
    $global:LASTEXITCODE = 0
    Write-Host "   lockfiles changed. Commit them on a branch and open a pull request:" -ForegroundColor Yellow
    Write-Host "     git switch -c chore/update-lockfiles"
    Write-Host "     git add bun.lock validation/uv.lock"
    Write-Host "     git commit -m `"chore: update lockfiles`""
    Write-Host "     git push -u origin chore/update-lockfiles"
  } else {
    Write-Host "   lockfiles unchanged"
  }
}

Write-Host ""
Write-Host "Summary" -ForegroundColor Cyan
$results.GetEnumerator() | ForEach-Object { "{0,-42} {1}" -f $_.Key, $_.Value }
if ($results.Values -match "FAILED") {
  Write-Host ""
  Write-Host "Some steps failed. Copy this window's text into the chat and Claude will fix them." -ForegroundColor Yellow
  exit 1
}
Write-Host ""
Write-Host "All done. Start the web app with: bun run dev" -ForegroundColor Green
