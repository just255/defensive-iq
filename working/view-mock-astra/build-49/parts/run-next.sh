#!/usr/bin/env bash
# bash run-next.sh <prompt file> <run folder number> [effort, high unless given]: the next Astra part, run from build-49/parts.
cd "$(dirname "$0")" || exit 1
H=$(cygpath -m "$PWD")
python -B C:/Users/just_/.claude/tools/agent_run.py --cli codex --model gpt-6.2-astra --effort "${3:-high}" --sandbox workspace-write \
  --prompt-file "$1" --cwd "$H" --out-dir "$H/../parts-run-$2" --max-wait-minutes 60
cat "../parts-run-$2/last.txt"
