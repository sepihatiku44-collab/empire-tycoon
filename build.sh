#!/bin/sh
# 1) Python makes the meshes  2) TypeScript compiles the game  3) everything becomes one HTML file
set -e
cd "$(dirname "$0")"
python3 tools/gen_models.py gen/meshes.js
npx tsc
{ cat src/page.html
  for f in gen/meshes.js build/economy.js build/materials.js build/models.js build/world.js build/game.js; do echo '<script>'; cat $f; echo '</script>'; done
  echo '</body></html>'; } > dist/index.html
ls -l dist/index.html
