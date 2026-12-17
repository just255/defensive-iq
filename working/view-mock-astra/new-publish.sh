#!/usr/bin/env bash
# Template for the next publish script: copy to build-<N>/publish.sh and fill in every <placeholder>. Run from anywhere.
# It refuses a page that has not passed every test (node test-all.mjs <prefix>), and a missing path, before it writes anything.
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json .claude/jobs/review-later.md .claude/jobs/ledger.md
  "$J/build-<N>/publish.sh"
  # one quoted path per file this build changed or added (unquoted, a brace list such as $J/build-<N>/{a.js,b.css} also works):
  "<path of a file this build changed>"
)
# git add with one missing path stages nothing, so name the missing one before anything is written
for f in "${FILES[@]}"; do [ -e "$f" ] || { echo "missing: $f"; exit 1; }; done
cat >> .claude/jobs/review-later.md <<'EOF'

## v<N>: <title> (<date>)

1. <what changed, with the source files and the check that covers it>
2. <what was fixed, and since which version it was broken>
EOF
COUNTS=$(node -e 'const t=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).tests;console.log(t.filter(x=>x.endsWith("-check.mjs")).length+" node checks and "+t.filter(x=>x.startsWith("shoot.mjs ")).length+" browser specs")' $J/build-18/passed.json)
echo "| <date> | the Count v<N>: <title> (<owner request ids>) | <who> | <model> | - | - | - | live; $COUNTS pass; <review note> |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v<N>: <title>

<what the player sees now, in plain sentences>

<what was fixed>

Co-Authored-By: <model name> <noreply@anthropic.com>
Claude-Session: <session url>
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":<N>' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=<N>" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
