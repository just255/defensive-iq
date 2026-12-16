# Stops the interrupted rev3 run: its node by command line, then every chrome on this folder's .headless- profiles.
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -match 'shoot\.mjs forgive' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Start-Sleep 2
Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -match 'view-mock-astra[\\/]+\.headless-' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep 2
"left: " + @(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -match '\.headless-' }).Count
