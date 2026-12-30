# Rendering Pipeline Modernization — Quality Gates and Roadmap

## Scope and current baseline

Empire Tycoon runs a custom Three.js WebGL renderer with procedural geometry and shaders, ACES filmic tone mapping, PBR-like materials, procedural IBL, dynamic day/night weather, and PCF soft shadows. The browser includes an iOS context-loss recovery path, adaptive quality and device-specific GPU caps. It is **not** an AAA pipeline and the project has no measured device/visual regression benchmark establishing that standard.

## R1 — Color management, lighting stability, GPU budget (this PR)

- Explicit output encoding: sRGB.
- Retain ACES filmic tonemapping and smoothly interpolate modest exposure targets in night/storm sequences, preventing abrupt jumps.
- Cap internal canvas pixel counts to ~1.6 million mobile and ~5.2 million desktop **before** applying existing user quality and adaptive quality limits.
- Preserve antialiasing-off policy for phones, mobile 1024 shadow atlas, shadow map context recovery and game save formats.
- Low-impact rendering changes require screenshot comparisons, physical iPhone testing and performance sampling before claiming quality gains.

## R1b — Opt-in rendering diagnostics (this PR)

- Open a development build with `?renderStats=1` to display a small, non-interactive diagnostics overlay.
- Once per ~1 second of rendered frames, show rendered FPS estimate, device pixel ratio, draw calls, triangles and Three.js geometry/texture counters.
- Disabled in ordinary play, no gameplay/Cloud Save mutation, does not send telemetry to any server.
- FPS here reflects application frames, not isolated GPU execution time; draw counts and memory counters are Three.js estimates, not total device VRAM. Cross-device testing remains mandatory.

## R2 — Materials and reflections

- Audit color-space declarations for all custom procedurally generated albedo/emissive/normal textures.
- Calibrate physically based roughness/metalness/emissive response and environment prefiltering by building category.
- Introduce shared texture and material pooling; measure VRAM before raising any anisotropy, atlas resolution or reflection cost.
- Verify custom water, fog and environmental shaders remain tonally consistent with the Three.js renderer; custom ShaderMaterial does not automatically inherit every lighting/tone-mapping step.

## R3 — Shadows and atmospheric depth

- Evaluate contact shadows, small-area shadow approximations and cascaded directional shadows on powerful hardware *only if tested*, with lighter fallback on mobile.
- Add reproducible night/rain/sunset references and shadow bias/leak tests; avoid shadow-map reallocations every frame.
- Keep the current mobile GPU cap unless physical measurements support changes.

## R4 — Scalable postprocessing

- Prototype HDR-aware bloom, ambient occlusion, TAA/FXAA and color grading as **optional** tiers with explicit pixel/time budgets and fallback.
- Never run a heavyweight desktop-only postprocess chain on iPhone by default.
- Disable/restore GPU resources safely on context loss and when the tab is backgrounded.

## R5 — Geometry, visibility and LOD

- Author optimized LOD0/LOD1/LOD2 meshes and instancing for repeated building components and city props.
- Add occlusion/frustum-aware budgeting and shared meshes where practical, avoiding gameplay culling of real economic objects.
- Measure draw calls, triangles, geometry and texture memory by scene.

## R6 — Release acceptance

- Benchmark at least one low-end mobile, iPhone Safari and desktop device in Starter City, dense late-game map, night and storm.
- Record 1% low FPS, median FPS, frame time, draw calls, triangles, GPU render resolution, memory/context-loss events and startup times.
- Verify Cloud Save, fleet caps (10 per category), builder slots, Diamonds and the exact deployment SHA.
- Add screenshot-diff approval for day, sunset, storm and night. No assertion of 'AAA' without artwork, measured quality and device validation.

### Proposed performance targets (not yet measured)

- Desktop: stable 60 FPS at validated quality settings.
- Mid-range mobile: stable 30 FPS with no WebGL context loss and graceful feature fallback.
- Avoid exceeding platform memory limits; validate on real hardware, not only an emulator.

The first step changes only rendering behavior. It does not introduce postprocessing, new 3D assets, new game mechanics or Cloud Save changes.
