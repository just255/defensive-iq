"""Waits until Astra has used another 20% of its 5-hour limit, then draws the part as it stands (the owner, 2026-12-16:
"at every 20% usage of its 5hrs, I want to see where its at"). Run in this folder, beside the Astra job:
  python -B checkpoint.py <percent to wait for> <piece> [more pieces]
Exit 0: reached, out/checkpoint-<percent>.png is the picture. Exit 3: the job ended first (its run folder holds a report);
the picture is drawn then too. Exit 1: the picture could not be drawn, saying why (a half-saved part can do that)."""
import json
import os
import shutil
import subprocess
import sys
import time

METER = os.path.expanduser('~/.claude/tools/codex_meter.py')
EVERY_S = 30


def used():
    said = subprocess.run([sys.executable, '-B', METER], capture_output=True, text=True).stdout.strip()
    window = json.loads(said)['five_hour'] if said else None
    return 0 if not window or window['reset'] else window['pct']


def running():
    said = subprocess.run(['powershell', '-NoProfile', '-Command',
                           "@(Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'python' -and $_.CommandLine -match 'agent_run' -and $_.CommandLine -match 'view-mock-astra' }).Count"],
                          capture_output=True, text=True).stdout.strip()
    return said != '0'


goal, pieces = int(sys.argv[1]), sys.argv[2:]
ended = False
while used() < goal and not ended:
    time.sleep(EVERY_S)
    ended = not running()
print(f'used {used()}% of the 5 hours; job {"ended" if ended else "running"}')
for step in (['node', 'export.mjs'], [sys.executable, '-B', 'view.py', 'piece']):
    if 'view.py' in step:
        with open('out/parts.json', encoding='utf-8') as f:
            made = json.load(f)['athlete']['pieces']
        print('not made yet:', ' '.join(n for n in pieces if n not in made) or 'none')
        step = step + [n for n in pieces if n in made]
    done = subprocess.run(step, capture_output=True, text=True)
    # export.mjs exits 1 on a problem it lists, and still writes the parts; only view.py's failure leaves no picture.
    if done.returncode and 'view.py' in step:
        print('no picture:', (done.stderr or done.stdout)[-600:])
        sys.exit(1)
picture = f'out/checkpoint-{goal}.png'
shutil.copy('out/piece.png', picture)
print(picture)
sys.exit(3 if ended else 0)
