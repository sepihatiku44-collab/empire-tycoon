#!/bin/sh
# Warns when the save guard in index.ts is pinned to rules older than the ones in this commit. Never fails the build:
# the pin can only move after the new rules have been pushed.
cd "$(dirname "$0")/.."
rules=supabase/functions/save/rules.js
pin=$(sed -n 's/.*empire-tycoon@\([0-9a-f]\{40\}\).*/\1/p' supabase/functions/save/index.ts)
[ -n "$pin" ] || { echo "::error::No pinned commit found in index.ts"; exit 1; }
old=$(git rev-parse --verify -q "$pin:$rules") || { echo "::warning::Pinned commit $pin is not in this clone"; exit 0; }
if [ "$old" = "$(git hash-object $rules)" ]; then echo "Server rules match ($pin)"
else echo "::warning file=supabase/functions/save/index.ts::The save guard is pinned to older rules ($pin). Move the pin and deploy the save function again."; fi
