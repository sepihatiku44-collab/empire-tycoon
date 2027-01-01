#!/bin/sh
# 1) Python makes the meshes  2) TypeScript compiles the game  3) everything becomes one HTML file
set -e
cd "$(dirname "$0")"
mkdir -p gen docs/assets
# Publish original lightweight home illustration alongside the generated HTML.
cp assets/premium-home-skyline.svg docs/assets/premium-home-skyline.svg
# Optional generated HQ background; keep legacy skyline until artwork is committed.
if [ -f assets/empire-hq-showcase.webp ]; then cp assets/empire-hq-showcase.webp docs/assets/empire-hq-showcase.webp; fi
python3 tools/gen_models.py gen/meshes.js
npx tsc
# the same rules, as a module for the save guard on the server
{ echo 'export function rules() {'; cat build/economy.js build/trade.js build/risk.js build/guard.js; echo 'return { check: GUARD.check, fresh };'; echo '}'; } > supabase/functions/save/rules.js
{ cat src/page.html
  for f in gen/meshes.js build/economy.js build/train_evolution.js build/trade.js build/risk.js build/materials.js build/models.js build/smooth.js build/buildings.js build/flyers.js build/physics.js build/astra.js build/harbour.js build/world.js build/cloud.js build/game.js build/extras.js build/sinks.js build/shop.js build/mayor.js build/calendar.js build/upgrades.js build/upkeep.js build/orbit.js build/globe.js build/sats.js build/disaster.js build/command.js build/steward.js; do echo '<script>'; cat $f; echo '</script>'; done
  echo '</body></html>'; } > docs/index.html
ls -l docs/index.html
