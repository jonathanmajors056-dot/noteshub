[CmdletBinding()]
param(
    [string]$Branch = 'main',

    [string]$GitHubUsername = 'jonathanmajors056-dot',

    [switch]$SkipInstall,

    [switch]$SkipPrepare
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$expectedRemote = 'https://github.com/jonathanmajors056-dot/noteshub.git'

Push-Location $repoRoot
try {
    $remote = (& git remote get-url origin 2>&1 | Out-String).Trim()
    if ($LASTEXITCODE -ne 0) {
        throw 'This script must run from a NotesHub Git clone with an origin remote.'
    }
    $normalizedRemote = $remote.TrimEnd('/')
    if (-not $normalizedRemote.EndsWith('.git', [System.StringComparison]::OrdinalIgnoreCase)) {
        $normalizedRemote = "$normalizedRemote.git"
    }
    if (-not $normalizedRemote.Equals($expectedRemote, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "Unexpected origin '$remote'. Expected the private NotesHub repository. Nothing was changed."
    }

    $syncScript = Join-Path $PSScriptRoot 'noteshub-sync.ps1'
    & pwsh -NoProfile -File $syncScript -Action Resume -Branch $Branch -GitHubUsername $GitHubUsername
    if ($LASTEXITCODE -ne 0) {
        throw "Repository resume failed with exit code $LASTEXITCODE. Local work was not reset or stashed."
    }

    $nodeVersion = (& node --version 2>&1 | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or $nodeVersion -notmatch '^v24\.14\.\d+$') {
        throw "NotesHub requires Node.js 24.14.x; found '$nodeVersion'. Install the official Node.js 24.14.x release, then rerun this script."
    }

    $npmVersion = (& npm --version 2>&1 | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or $npmVersion -ne '11.9.0') {
        throw "package.json pins npm 11.9.0; found '$npmVersion'. Use npm 11.9.0, then rerun this script."
    }

    $pythonVersion = (& python --version 2>&1 | Out-String).Trim()
    if ($LASTEXITCODE -ne 0 -or $pythonVersion -notmatch '^Python 3\.') {
        throw "Python 3 is required; found '$pythonVersion'. Install Python 3, then rerun this script."
    }

    Write-Output "Runtime verified: $nodeVersion, npm $npmVersion, $pythonVersion."

    if (-not $SkipInstall) {
        & npm ci
        if ($LASTEXITCODE -ne 0) {
            throw "npm ci failed with exit code $LASTEXITCODE. No repository files were reset."
        }
    }

    if (-not $SkipPrepare) {
        & python scripts/prepare_noteshub_deploy.py
        if ($LASTEXITCODE -ne 0) {
            throw "Deployment preparation failed with exit code $LASTEXITCODE."
        }
    }

    Write-Output "NotesHub bootstrap finished on branch '$Branch'."
    Write-Output 'Uncommitted source changes, local secrets, and running processes are not synchronized.'
} finally {
    Pop-Location
}
