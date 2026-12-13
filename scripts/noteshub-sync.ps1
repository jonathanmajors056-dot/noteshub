[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('Status', 'Resume', 'Start', 'Publish')]
    [string]$Action,

    [string]$Branch,

    [string]$GitHubUsername = 'jonathanmajors056-dot'
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$expectedRemote = 'https://github.com/jonathanmajors056-dot/noteshub.git'

function Invoke-Git {
    param([Parameter(Mandatory = $true)][string[]]$GitArgs)
    & git @GitArgs
    if ($LASTEXITCODE -ne 0) {
        throw "Git command failed (exit $LASTEXITCODE): git $($GitArgs -join ' ')"
    }
}

function Get-GitText {
    param([Parameter(Mandatory = $true)][string[]]$GitArgs)
    $result = & git @GitArgs 2>&1
    if ($LASTEXITCODE -ne 0) {
        throw ('Git command failed (exit ' + $LASTEXITCODE + '): git ' + ($GitArgs -join ' ') + [Environment]::NewLine + ($result -join [Environment]::NewLine))
    }
    return (($result | Out-String).Trim())
}

function Assert-CleanWorktree {
    $state = Get-GitText -GitArgs @('status', '--porcelain')
    if ($state) {
        throw ('Working tree has uncommitted changes. Nothing was changed by this script.' + [Environment]::NewLine + $state + [Environment]::NewLine + 'Commit or preserve the changes, then retry.')
    }
}

function Assert-ExpectedRemote {
    $configuredRemote = Get-GitText -GitArgs @('remote', 'get-url', 'origin')
    $normalized = $configuredRemote.TrimEnd('/')
    if (-not $normalized.EndsWith('.git', [System.StringComparison]::OrdinalIgnoreCase)) {
        $normalized = "$normalized.git"
    }
    if (-not $normalized.Equals($expectedRemote, [System.StringComparison]::OrdinalIgnoreCase)) {
        throw "Unexpected origin remote '$configuredRemote'. Expected '$expectedRemote'. No sync was performed."
    }
}

function Set-RepositoryAccount {
    $current = & git config --local --get credential.username 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $current -or $current.Trim() -ne $GitHubUsername) {
        Invoke-Git -GitArgs @('config', '--local', 'credential.username', $GitHubUsername)
    }
}

function Assert-TaskBranchName {
    param([string]$Value)
    if ($Value -notmatch '^codex/[A-Za-z0-9][A-Za-z0-9._-]*$') {
        throw 'Branch must use codex/<short-task-name>, for example codex/handoff-docs.'
    }
}

Push-Location $repoRoot
try {
    Assert-ExpectedRemote

    if ($Action -eq 'Status') {
        Write-Output "Repository: $repoRoot"
        Write-Output "Origin: $(Get-GitText -GitArgs @('remote', 'get-url', 'origin'))"
        Invoke-Git -GitArgs @('status', '--short', '--branch')
        Invoke-Git -GitArgs @('branch', '-vv')
        return
    }

    Set-RepositoryAccount

    if ($Action -eq 'Resume') {
        Assert-CleanWorktree
        Invoke-Git -GitArgs @('fetch', '--prune', 'origin')

        $currentBranch = Get-GitText -GitArgs @('branch', '--show-current')
        if (-not $currentBranch) {
            throw 'Detached HEAD detected. Switch to a named branch before resuming.'
        }
        $targetBranch = if ($Branch) { $Branch } else { $currentBranch }

        if ($targetBranch -ne $currentBranch) {
            & git show-ref --verify --quiet "refs/heads/$targetBranch"
            $localExists = $LASTEXITCODE -eq 0
            if ($localExists) {
                Invoke-Git -GitArgs @('switch', '--', $targetBranch)
            } else {
                & git show-ref --verify --quiet "refs/remotes/origin/$targetBranch"
                $remoteExists = $LASTEXITCODE -eq 0
                if (-not $remoteExists) {
                    throw "Branch '$targetBranch' is not present locally or on origin. No branch was created."
                }
                Invoke-Git -GitArgs @('switch', '--track', '-c', $targetBranch, "origin/$targetBranch")
            }
        }

        $upstream = Get-GitText -GitArgs @('rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}')
        $expectedUpstream = "origin/$targetBranch"
        if ($upstream -ne $expectedUpstream) {
            throw "Branch '$targetBranch' tracks '$upstream', expected '$expectedUpstream'. No merge was attempted."
        }
        Invoke-Git -GitArgs @('merge', '--ff-only', '@{u}')
        Write-Output "Resumed '$targetBranch' from $upstream with fast-forward only."
        Write-Output 'Read AGENTS.md, EXECUTION_STATE.md, HANDOFF.md, and DEPLOYMENT.md before editing.'
        return
    }

    if ($Action -eq 'Start') {
        if (-not $Branch) { throw '-Branch codex/<short-task-name> is required for Start.' }
        Assert-TaskBranchName -Value $Branch
        Assert-CleanWorktree
        $currentBranch = Get-GitText -GitArgs @('branch', '--show-current')
        if ($currentBranch -ne 'main') {
            throw "Start must begin from main, but current branch is '$currentBranch'. Resume or finish that branch first."
        }
        Invoke-Git -GitArgs @('fetch', '--prune', 'origin')
        Invoke-Git -GitArgs @('merge', '--ff-only', 'origin/main')
        & git show-ref --verify --quiet "refs/heads/$Branch"
        $localExists = $LASTEXITCODE -eq 0
        & git show-ref --verify --quiet "refs/remotes/origin/$Branch"
        $remoteExists = $LASTEXITCODE -eq 0
        if ($localExists -or $remoteExists) {
            throw "Branch '$Branch' already exists. Use -Action Resume -Branch '$Branch' instead."
        }
        Invoke-Git -GitArgs @('switch', '-c', $Branch)
        Write-Output "Started '$Branch' from the latest origin/main."
        Write-Output 'Only one machine should edit this task branch at a time.'
        return
    }

    if ($Action -eq 'Publish') {
        Assert-CleanWorktree
        $currentBranch = Get-GitText -GitArgs @('branch', '--show-current')
        if (-not $currentBranch -or $currentBranch -eq 'main') {
            throw 'Publish requires a committed task branch; publishing main is blocked.'
        }
        Assert-TaskBranchName -Value $currentBranch
        Invoke-Git -GitArgs @('fetch', '--prune', 'origin')

        & git show-ref --verify --quiet "refs/remotes/origin/$currentBranch"
        $remoteBranchExists = $LASTEXITCODE -eq 0
        if ($remoteBranchExists) {
            & git merge-base --is-ancestor "origin/$currentBranch" HEAD
            if ($LASTEXITCODE -ne 0) {
                throw "Remote branch origin/$currentBranch contains commits not in this checkout. Nothing was pushed; resume and inspect the branch first."
            }
            Invoke-Git -GitArgs @('push', '--set-upstream', 'origin', "HEAD:refs/heads/$currentBranch")
        } else {
            & git merge-base --is-ancestor origin/main HEAD
            if ($LASTEXITCODE -ne 0) {
                throw 'Task branch does not descend from the current origin/main. Nothing was pushed.'
            }
            Invoke-Git -GitArgs @('push', '--set-upstream', 'origin', "HEAD:refs/heads/$currentBranch")
        }
        Write-Output "Published '$currentBranch' using a normal fast-forward push."
        Write-Output 'Update HANDOFF.md before moving to another machine.'
        return
    }
} finally {
    Pop-Location
}
