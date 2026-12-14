# SHEET-10 CPU cap rule (orchestrator P1 2026-12-14 ~19:58Z; ruling (b) ~20:10Z): every headless Chrome run in this
# job is launched through this script. It starts node at affinity 0xF (logical cores 0-3) and BelowNormal priority,
# and a watcher re-applies both once a second, until node exits, to every process of this run: node's descendants
# and every chrome.exe whose command line names this run's .headless-* profile. The watcher is needed because
# Chrome's GPU process resets itself to all 28 cores at AboveNormal (artifacts/SHEET-10/lead-cap-check.txt).
# Usage (from Git Bash, in J):
#   powershell -NoProfile -ExecutionPolicy Bypass -File build-10/run-capped.ps1 -Log <out> -Err <err> -Rc <rcfile> -NodeArgs "<args>"
# It runs `node <NodeArgs>` in this script's parent folder (J), writes node's exit code to -Rc, and prints one line
# per process the watcher had to re-cap (`recap <pid> <name> affinity 0x.. priority ..`) plus a final count.
param(
  [Parameter(Mandatory = $true)][string]$Log,
  [Parameter(Mandatory = $true)][string]$Err,
  [Parameter(Mandatory = $true)][string]$Rc,
  [Parameter(Mandatory = $true)][string]$NodeArgs
)
$Affinity = [IntPtr]0xF
$Priority = [System.Diagnostics.ProcessPriorityClass]::BelowNormal

# This run's processes: node's descendants (node and chrome only), plus every chrome.exe naming a profile one of them
# uses (`--user-data-dir=...\.headless-XXXXXX`).
function Get-RunPids([int]$root) {
  $all = @(Get-CimInstance Win32_Process -Filter "Name='chrome.exe' or Name='node.exe'")
  $ids = @($root); $frontier = @($root)
  while ($frontier.Count -gt 0) {
    $next = @($all | Where-Object { $frontier -contains [int]$_.ParentProcessId -and $ids -notcontains [int]$_.ProcessId } |
      ForEach-Object { [int]$_.ProcessId })
    $ids += $next; $frontier = $next
  }
  $profiles = @($all | Where-Object { $ids -contains [int]$_.ProcessId -and $_.CommandLine -match '\.headless-[A-Za-z0-9]+' } |
    ForEach-Object { [regex]::Match($_.CommandLine, '\.headless-[A-Za-z0-9]+').Value } | Sort-Object -Unique)
  foreach ($pr in $profiles) {
    $ids += @($all | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($pr) -and $ids -notcontains [int]$_.ProcessId } |
      ForEach-Object { [int]$_.ProcessId })
  }
  return $ids
}

function Set-Cap([int]$id) {
  $q = Get-Process -Id $id -ErrorAction SilentlyContinue
  if (-not $q) { return 0 }
  try {
    if ($q.ProcessorAffinity -ne $Affinity -or $q.PriorityClass -ne $Priority) {
      $was = "affinity 0x{0:X} priority {1}" -f [int64]$q.ProcessorAffinity, $q.PriorityClass
      $q.ProcessorAffinity = $Affinity; $q.PriorityClass = $Priority
      [Console]::Out.WriteLine(("recap {0} {1} {2}" -f $id, $q.ProcessName, $was))  # not function output
      return 1
    }
  } catch { }  # the process exited between the read and the write
  return 0
}

$dir = Split-Path -Parent $PSScriptRoot
$p = Start-Process -FilePath node -ArgumentList $NodeArgs -WorkingDirectory $dir -PassThru -NoNewWindow `
  -RedirectStandardOutput $Log -RedirectStandardError $Err
$null = $p.Handle  # keep the handle so ExitCode is readable after exit
$p.ProcessorAffinity = $Affinity; $p.PriorityClass = $Priority
Write-Output ("capped pid " + $p.Id + " affinity " + $p.ProcessorAffinity + " priority " + $p.PriorityClass)
$recaps = 0
while (-not $p.HasExited) {
  foreach ($id in (Get-RunPids $p.Id)) { $recaps += (Set-Cap $id) }
  Start-Sleep -Milliseconds 1000
}
$p.WaitForExit()
Write-Output ("watcher done: " + $recaps + " recaps; node exit " + $p.ExitCode)
Set-Content -Path $Rc -Value $p.ExitCode
