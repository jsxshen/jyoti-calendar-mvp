# One-shot: GitHub login -> create remote repo -> push -> create 40 issues
# Usage (from repo root):
#   powershell -ExecutionPolicy Bypass -File docs\exports\setup-github.ps1
#   powershell -ExecutionPolicy Bypass -File docs\exports\setup-github.ps1 -RepoName "jyoti-calendar-mvp" -Private

param(
    [string]$RepoName = "jyoti-calendar-mvp",
    [switch]$Private,
    [switch]$SkipIssues,
    [string]$GhPath = "C:\Program Files\GitHub CLI\gh.exe",
    [string]$GitPath = "C:\Program Files\Git\cmd\git.exe"
)

$ErrorActionPreference = "Stop"
$Root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
Set-Location $Root

if (-not (Test-Path $GhPath)) { throw "gh not found at $GhPath. Install: winget install GitHub.cli" }
if (-not (Test-Path $GitPath)) { throw "git not found at $GitPath. Install: winget install Git.Git" }

Write-Host "==> Checking GitHub auth..." -ForegroundColor Cyan
& $GhPath auth status 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Not logged in. Starting browser login (complete the prompt)..." -ForegroundColor Yellow
    & $GhPath auth login -h github.com -p https -w
}

Write-Host "==> Creating GitHub repository: $RepoName" -ForegroundColor Cyan
$visibility = if ($Private) { "--private" } else { "--public" }
& $GhPath repo create $RepoName $visibility --source=. --remote=origin --push

Write-Host "==> Repository URL:" -ForegroundColor Green
& $GhPath repo view --json url -q .url

if (-not $SkipIssues) {
    Write-Host "==> Creating 40 issues..." -ForegroundColor Cyan
    & powershell -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot "create-github-issues.ps1")
}

Write-Host ""
Write-Host "Done." -ForegroundColor Green
