# Premium Empire Tycoon login / home redesign

## Reference and implementation
Design based on the user-approved luxury navy-and-gold Empire Tycoon landing mockup. This implementation uses an **original authored SVG** skyline rather than embedding the static mockup screenshot, allowing responsive layout and independently accessible, working controls.

- `src/page.html`: restructured visual HTML and premium CSS; preserved `start`, `sf`, `sm`, `sl`, `sn`, `sb`, `home-retry`, `home-sync`, `home-name`, `home-level`, `home-worth`, `home-builders` identifiers.
- `assets/premium-home-skyline.svg`: lightweight, static waterfront-business skyline; no WebGL or timers.
- `build.sh`: copies the illustration into `docs/assets` for GitHub Pages publishing.
- `tests/home-premium-landing.test.js`: checks UI identity and contract, conditional cloud status, mobile sizes, visual asset publishing.

## Security, progression and review
Cloud Verified remains conditional on `CLOUD.canPlay()`: visual work does not imply Cloud Save has been verified. Existing account login, retry, form submit, save gating, game state, economy, premium Diamonds and Region #18 registry remain unchanged.

This PR is stacked on unmerged R6E PR #80, then R6D #79, R6C #78, R6B #77 and R6A #76. Keep it **Draft**; no merge/deploy without approval and a physical iPhone Safari visual check. CI validates source and build, not pixel fidelity on device.

## CI workflow staging
The repository's existing PR workflow targets `main` only. PR #81 may temporarily target `main` for verification, then must be returned to `feature/r6e-global-trade-events`. Its Draft status must be maintained and it must not be merged or deployed.
