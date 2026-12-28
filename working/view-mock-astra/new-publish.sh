#!/usr/bin/env bash
# Template for the next publish script: copy to build-<N>/publish.sh and fill in every <placeholder>. Run from anywhere.
# It refuses a page whose tests have not all passed, or whose files changed since (node test-all.mjs <prefix>), a missing path,
# and a changed source of the page that FILES leaves out, before it writes anything.
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json .claude/jobs/review-later.md .claude/jobs/ledger.md
  "$J/build-<N>/publish.sh"
  # one quoted path per file this build changed, added or removed (unquoted, a brace list such as $J/build-<N>/{a.js,b.css} also works):
  "<path of a file this build changed>"
)
# git add with one missing path stages nothing, so name the missing one before anything is written (a removed file git still has is fine)
for f in "${FILES[@]}"; do [ -e "$f" ] || git ls-files --error-unmatch -- "$f" > /dev/null 2>&1 || { echo "missing: $f"; exit 1; }; done
# The page never goes live without what builds it: the top folder or file of every part page/page.html names and of every module
# the page loads, and the tools that build, stamp and check the page. One of them that is changed, new or removed has to be in FILES.
# A module that is not there at all stops it here, by name.
# park-builder.html is the page "Create a park" opens. Nothing the game's page loads names it, so it is asked for by name here.
[ -f $J/park-builder.html ] || { echo "missing: $J/park-builder.html"; exit 1; }
SOURCES=$(cd $J && node --input-type=module -e 'import { pageModules, pagePieces } from "./build-page.mjs"; for (const top of new Set([...pagePieces(".").map(({ file }) => file), ...pageModules(".")].map((file) => file.split("/")[0]))) console.log(process.argv[1] + "/" + top);' $J)
UNLISTED=$(git status --porcelain --untracked-files=all -- $SOURCES $J/{build-page,read-text,version,page-check,tl-blocks,test-all,test-record,spec-table,coverage,run-checks}.mjs $J/park-builder.html "${FILES[@]/#/:(exclude)}")
[ -z "$UNLISTED" ] || { echo "changed, but not in FILES:"; echo "$UNLISTED"; exit 1; }
cat >> .claude/jobs/review-later.md <<'EOF'

## v<N>: <title> (<date>)

1. <what changed, with the source files and the check that covers it>
2. <what was fixed, and since which version it was broken>
EOF
# What ran for this version, and what is carried from an earlier one: the same line the test run ended with.
COUNTS=$(cd $J && node test-all.mjs --counts)
echo "| <date> | the Count v<N>: <title> (<owner request ids>) | <who> | <model> | - | - | - | live; $COUNTS; <review note> |" >> .claude/jobs/ledger.md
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
