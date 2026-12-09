#!/usr/bin/env bash
# Run one local trial: the kit's vault, then main.ts against it, then the kit's scorer.
# Usage: scripts/trial.sh <kit-dir> [entry]
set -u
kit="${1:?kit dir}"
entry="${2:-main.ts}"
here="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trial="$tmp/state"
mkdir -p "$trial"

MAKEFUN_ENV_PORT=0 \
MAKEFUN_ENV_DATA_DIR="$kit/practice/trial-0/input/env" \
MAKEFUN_STATE_DIR="$trial" \
node "$kit/program/env/server.mjs" >"$tmp/vault.log" 2>&1 &
vault=$!

for _ in $(seq 1 100); do
  [ -f "$trial/ready" ] && break
  sleep 0.05
done
if [ ! -f "$trial/ready" ]; then
  echo "vault did not start"; cat "$tmp/vault.log"; kill "$vault" 2>/dev/null; exit 1
fi
port="$(node -e 'process.stdout.write(String(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).port))' "$trial/ready")"
echo "vault on 127.0.0.1:$port"

start=$(date +%s%N)
MAKEFUN_ENV_URL="http://127.0.0.1:$port" \
MAKEFUN_PROMPT_FILE="$kit/practice/trial-0/input/prompt.txt" \
MAKEFUN_TRIAL_SEED="0000000000000000000000000000000000000000000000000000000000000000" \
node "$here/$entry"
code=$?
end=$(date +%s%N)
echo "agent exit $code in $(( (end-start)/1000000 )) ms"

kill -TERM "$vault"
wait "$vault" 2>/dev/null

mkdir -p "$tmp/scores"
MAKEFUN_OUTPUT_DIR="$trial/export" \
MAKEFUN_REFERENCE_DIR="$kit/practice/trial-0/reference" \
MAKEFUN_SCORES_DIR="$tmp/scores" \
node "$kit/program/scorer/score.mjs"
scored=$?
echo "--- calls"
cat "$trial/calls.ndjson" 2>/dev/null
echo "--- score file"
cat "$tmp/scores/scores.json" 2>/dev/null
echo "work dir: $tmp"
exit "$scored"
