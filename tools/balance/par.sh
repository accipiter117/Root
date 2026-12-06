#!/bin/bash
# Campaign bot games split over two processes: tools/balance/par.sh N
# Env: O (game options JSON), T (table overrides JSON), F (factions), BASE (first seed offset), OUT (save merged JSON).
D=$(cd "$(dirname "$0")" && pwd); N=${1:-40}; H=$((N/2)); B=${BASE:-0}
node "$D/run.mjs" $B $H > /tmp/bal-$$-a.json 2>/tmp/bal-$$-a.err &
node "$D/run.mjs" $((B+H)) $((N-H)) > /tmp/bal-$$-b.json 2>/tmp/bal-$$-b.err &
wait
node "$D/merge.mjs" /tmp/bal-$$-a.json /tmp/bal-$$-b.json
