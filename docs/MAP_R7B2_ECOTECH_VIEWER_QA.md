# MAP-R7B.2 — EcoTech 3D Asset Viewer & Visual QA

## Renderer and lifecycle audit
- Production Three.js rendering uses a WebGLRenderer in `src/world.ts`; existing live meshes use the `Geo` batch generator in `src/models.ts` and project-specific shader materials.
- The preview does **not** replace or reconfigure the production renderer or reuse game materials that depend on world shaders. Instead, it converts only the selected proposed asset's existing batched `Geo.geoms()` into four or fewer independently owned `MeshStandardMaterial` meshes.
- The preview creates a separate WebGL context **only on a deliberate user click**, renders on demand (no permanent RAF loop), caps pixel ratio at **1.5 on mobile / 2 on desktop**, and disables costly mobile antialiasing. Only one model can be open at once.
- Rotation via pointer drag and left/right buttons; zoom via controls or desktop mouse wheel; reset and close.
- Map background redraws reattach the same canvas without allocating a second context. Switching to another region or closing the panel frees geometry, materials, renderer and WebGL context; WebGL context loss reports an error and cleans up.
- Uses the existing R7A/R7B Region 17 survey preview; no renderer or WebGL objects are created at page boot solely for EcoTech.

## Scope and protections
- Region 17 remains **planning only**; Region 18 **NO GO**. `MAPS`, `LAYOUT`, `WHERE`, `PLOTS`, `KINDS`, income, trade, paid unlocks, save state and premium Diamonds do not change.
- The 3D asset viewer shows pre-visualization of eight concept buildings only, not a purchasable object or playable island.
- Does not affect the production island renderer; GPU memory is cleaned up when the preview closes.
- Automated tests run a mocked DOM/Three.js environment to verify actual open/rotate/zoom, context lifecycle, panel redraw reattachment, unsupported region guarding, GPU cleanup and mobile resolution caps.
- **Physical iPhone Safari visual, thermal, GPU memory and FPS validation is still UNVERIFIED.** Mock tests and CI cannot certify WebGL shading or visual quality.
- This Draft PR depends on unmerged R7B.1 #84, R7B #83 and R7A #82. Do not merge or deploy without explicit user authorization.

## CI workflow handling
The repository's pull_request workflow targets `main` only, so Draft PR #85 temporarily targets `main` for combined tests. Restore the base to `feature/r7b1-ecotech-3d-assets` after verification. This is not approval for merge or deployment.
