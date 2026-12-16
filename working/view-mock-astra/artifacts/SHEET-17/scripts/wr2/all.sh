cd "$(dirname "$0")" || exit 1
one() { ( cd "$1" && powershell -NoProfile -ExecutionPolicy Bypass -File build-10/run-capped.ps1 -Log "$2.txt" -Err "$2.err" -Rc "$2.rc" -NodeArgs "$3" > "$2.watch" 2>&1 ); }
one base w-physics physics-check.mjs
one base w-stats stats-check.mjs
one base w-forgive "shoot.mjs forgive"
one mut w-forgive "shoot.mjs forgive"
one rim w-high "shoot.mjs forgive"
echo done > all.done
