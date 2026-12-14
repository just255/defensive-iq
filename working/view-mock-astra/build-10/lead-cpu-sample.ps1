# Lead's CPU sample for SHEET-10's CPU cap rule. For -Windows consecutive windows of -Seconds each (default 6 x 5 s =
# 30 s) it prints, for every process of the run under node -RootPid (node's node/chrome descendants plus every
# chrome.exe naming the same .headless-* profile, as run-capped.ps1 finds them), the CPU used in that window as
# logical cores, its affinity and priority, then the tree total and the whole machine's % Processor Time. Last line:
# PASS when every sampled process showed affinity 0xF in every window and every window's tree total is <= -MaxCores.
param([Parameter(Mandatory = $true)][int]$RootPid, [int]$Seconds = 5, [int]$Windows = 6, [double]$MaxCores = 4.5)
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
$ok = $true
for ($w = 1; $w -le $Windows; $w++) {
  $ids = Get-RunPids $RootPid
  $t0 = @{}; foreach ($i in $ids) { $q = Get-Process -Id $i -ErrorAction SilentlyContinue; if ($q) { $t0[$i] = $q.TotalProcessorTime.TotalSeconds } }
  $machine = Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval $Seconds -MaxSamples 1
  $sum = 0.0; $n = 0
  foreach ($i in $ids) {
    $q = Get-Process -Id $i -ErrorAction SilentlyContinue
    if ($q -and $t0.ContainsKey($i)) {
      $cores = ($q.TotalProcessorTime.TotalSeconds - $t0[$i]) / $Seconds; $sum += $cores; $n++
      $aff = [int64]$q.ProcessorAffinity
      if ($aff -ne 0xF) { $ok = $false }
      "w{0} {1,6} {2,-7} cores {3,6:N2} affinity 0x{4:X} priority {5}" -f $w, $i, $q.ProcessName, $cores, $aff, $q.PriorityClass
    }
  }
  if ($sum -gt $MaxCores) { $ok = $false }
  "w{0} tree {1} processes, total cores {2:N2} of {3} logical; machine {4:N1}% over {5} s" -f $w, $n, $sum, [Environment]::ProcessorCount, $machine.CounterSamples[0].CookedValue, $Seconds
  if ($n -eq 0) { "w{0} no live process (run ended)" -f $w; break }
}
if ($ok) { "CAP PASS: every sample affinity 0xF, every window total <= $MaxCores cores" } else { "CAP FAIL" }
