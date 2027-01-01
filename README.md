# 港羽 / Harbour Flight — development preview

An original third-person browser badminton game with local three-dimensional art, a following camera and two flight models. The current preview includes refined player rigging, directional feather-shuttle drag, a continuous hand grip, authored indoor stands and court flooring, and optional contact-timing guidance. It is a single-player practice game, not a finished competitive simulator.

Play: https://tobychito92.github.io/harbour-flight-badminton/

## 操作 / Controls
- WASD movement; J or Space serve/clear, K drop, L smash. A/D also influences horizontal aim. Mouse left click clears toward its horizontal position; right click drops.
- Touch screens: left virtual stick and separate clear/drop/smash buttons. Landscape gives more court space. The optional assisted footwork helps position the athlete but does not hit the shuttle for the player.
- Aero flight models shuttle orientation and quadratic directional drag; Classic is the simpler legacy flight model. Choose the model before starting a fresh match. Timing cues are suggestions, not automatic shots or a guarantee of contact.
- Rally scoring, first to five; pause/resume, rematch, Traditional Chinese and English. No persistent player records, account, analytics, remote runtime assets or network matchmaking.

## Source and local build
Python 3: `python3 build.py` recreates **both** `index.html` and `Harbour-Flight.html` from `src/` as identical self-contained HTML files. Open either with a WebGL-capable desktop browser, or host over HTTPS for phone use. The embedded runtime version remains 0.8.0 for this engineering preview; the project checkpoint describes subsequent refinements.

Node.js 18 or newer: `node --test --test-concurrency=1 tests/*.test.cjs`. This runs local source/geometry/physics/gameplay tests and a mock WebGL submission test; mock tests are not real GPU or device coverage. An optional portable browser smoke test requires Playwright and a configured browser (see `tests/browser.cjs`; `BROWSER=webkit node tests/browser.cjs` or chromium). It does not replace real-device testing.

`assets/athlete.blend` is the editable verified Blender authoring model; its corresponding packed runtime mesh is `src/athlete-data.js`. The browser build does not need Blender. See `authoring/README.md` before using stage-specific asset tools. `evidence/` contains already-published v0.1 historical evidence only, not proof of the new preview.

## Limits
This is an in-development original game, not measured real-device performance or final production art. The physics is an approximation (not per-string contact mechanics, calibrated equipment or complete officiating rules). See CHECKPOINT.md for the scoped verification status.
