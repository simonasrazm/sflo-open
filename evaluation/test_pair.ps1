# Native regression test. Run with PowerShell from a checkout or pass -Verifier.
param([string]$Verifier = (Join-Path $PSScriptRoot '../skills/so-waydriver/scripts/verify_pair.ps1'))
$ErrorActionPreference = 'Stop'
$Verifier = (Resolve-Path -LiteralPath $Verifier).ProviderPath
$work = Join-Path ([IO.Path]::GetTempPath()) ('sflo pair ' + [guid]::NewGuid().ToString('N'))
$u = '.scratch/labels/delivery/04-spelling.md'
$r = '.scratch/.sflo/04-spelling/run.md'
$c = '.scratch/.sflo/04-spelling/contract.md'
$files = @('item.txt','test item.txt')
$encoding = [Text.UTF8Encoding]::new($false)
function Write-Fixture([string]$Path, [string]$Body) {
    [IO.File]::WriteAllText((Join-Path $work $Path), $Body, $encoding)
}
function Test-Rejection([string]$Path, [string]$Change, [string]$State = 'active') {
    $old = Get-Content -LiteralPath $Path -Raw -Encoding UTF8
    Write-Fixture $Path $Change
    $failed = $false
    try { & $Verifier -Unit $u -State $State -Files $files | Out-Null } catch { $failed = $true }
    Write-Fixture $Path $old
    if (-not $failed) { throw "Accepted invalid data in $Path" }
}
New-Item -ItemType Directory -Path $work | Out-Null
Push-Location $work
try {
    New-Item -ItemType Directory -Path (Split-Path -Parent $u),(Split-Path -Parent $r) | Out-Null
    Write-Fixture $c "Preserve the weight and line breaks.`r`n"
    # Known digest for the exact UTF-8 CRLF fixture above, independent of the verifier.
    $hash = '6FB2DD179EFE5384D6FCBB5217099E2D9EB657C807FD36FC4C5381DE265B29A0'
    $unit = "Status: active`r`nOwner: local`r`nBlocked by: none`r`nRun: $r`r`n"
    $run = "Status: active`r`nOwner: local`r`nUnit: $u`r`nContract: $hash $c`r`n"
    Write-Fixture $u $unit
    Write-Fixture $r $run
    $receipt = & $Verifier -Unit $u
    if ($receipt -ne "Active pair verified. Contract SHA-256 $hash") { throw 'Valid pair rejected' }
    Test-Rejection $u ($unit.Replace('active','paused'))
    Test-Rejection $u ($unit + "Run: $r")
    Test-Rejection $r ($run.Replace('local','other'))
    Test-Rejection $r ($run.Replace($u,$c))
    Test-Rejection $r ($run.Replace($c,'wrong.md'))
    Test-Rejection $c 'tampered snapshot'
    Write-Fixture $files[0] 'abc'
    Write-Fixture $files[1] 'abc123'
    $candidate = (& $Verifier -Unit $u -Files $files)[0]
    if ($candidate -ne 'Candidate: item.txt BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD | test item.txt 6ca13d52ca70c883e0f0bb101e425a89e8624de51db2d2392593af6a84118090') { throw 'Incorrect candidate' }
    $review = "Reviewer: independent-qa`r`nVerdict: pass`r`n$candidate`r`n"
    Write-Fixture 'review.md' $review
    Test-Rejection $u ($unit.Replace('Blocked by: none','Blocked by: dependency'))
    foreach ($state in @('paused','waiting','accepted')) {
        $nextUnit = $unit.Replace('active',$state).Replace('local','none')
        $nextRun = $run.Replace('active',$state).Replace('local','none')
        Write-Fixture $u ($nextUnit + "Evidence: review.md`r`n")
        Write-Fixture $r ($nextRun + "$candidate`r`n")
        $receipt = & $Verifier -Unit $u -State $state -Files $files
        if ($state -eq 'paused') {
            if ($receipt[0] -notmatch '^# Tracker Operations' -or $receipt[1] -notmatch '^# Execution runs' -or
                $receipt[3] -notmatch 'Run: ' -or $receipt[4] -notmatch 'Unit: ' -or $receipt[6] -notmatch 'Preserve the weight') {
                throw 'Expected both reference bodies and saved claim data'
            }
            $receipt = $receipt[-1]
            Test-Rejection $u ($nextUnit.Replace('Blocked by: none','Blocked by: dependency')) $state
            Test-Rejection $r ($nextRun.Replace('Owner: none','Owner: other')) $state
            Test-Rejection $u ($nextUnit.Replace('Owner: none','Owner: other')) $state
        }
        if ($receipt -ne "$state pair verified. Contract SHA-256 $hash") { throw "Rejected $state" }
        Test-Rejection $u $unit $state
        if ($state -ne 'paused') {
            Test-Rejection $r $nextRun $state
            $validUnit = $nextUnit + "Evidence: review.md`r`n"
            Test-Rejection $u ($validUnit.Replace('Owner: none','Owner: markdown')) $state
            Test-Rejection $u ($validUnit.Replace('Owner: none','')) $state
            Write-Fixture $u ($validUnit.Replace('Owner: none','Owner: markdown'))
            Test-Rejection $r ($nextRun.Replace('Owner: none','Owner: markdown') + "$candidate`r`n") $state
            Write-Fixture $u $validUnit
        }
        if ($state -eq 'accepted') {
            Test-Rejection $u $nextUnit $state
            Test-Rejection $u ($validUnit.Replace('review.md','missing.md')) $state
            Test-Rejection 'review.md' ($review.Replace('pass','fail')) $state
            Test-Rejection 'review.md' ($review.Replace('independent-qa','')) $state
            Test-Rejection 'review.md' ($review.Replace('item.txt','other.txt')) $state
        }
    }
    Test-Rejection $files[0] 'mutated product' 'accepted'
    Test-Rejection $files[1] 'mutated test' 'accepted'
    Test-Rejection $r ($nextRun + $candidate.Split('|')[0]) 'accepted'
    Write-Output 'PASS: six positive and twenty-nine negative checks'
} finally {
    Pop-Location
    foreach ($path in @($u,$r,$c,$files[0],$files[1],'review.md')) {
        $file = Join-Path $work $path
        if ([IO.File]::Exists($file)) { [IO.File]::Delete($file) }
    }
    foreach ($dir in @('.scratch/labels/delivery','.scratch/labels','.scratch/.sflo/04-spelling','.scratch/.sflo','.scratch','.')) {
        $path = Join-Path $work $dir
        if ([IO.Directory]::Exists($path)) { [IO.Directory]::Delete($path,$false) }
    }
}
