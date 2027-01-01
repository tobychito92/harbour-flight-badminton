# 港羽 / Harbour Flight — v0.1.0
Original third-person browser badminton **gameplay prototype**. This is an early playable preview, not an art-complete build.

Play the published build: https://tobychito92.github.io/harbour-flight-badminton/
## Play
Open index.html or Harbour-Flight.html in a WebGL-enabled desktop browser, or use the GitHub Pages link above. No downloads, external fonts, analytics, accounts, music or remote assets. For a phone, serve the file over HTTPS; chat/file preview is not equivalent to Safari.
- Serve/clear: J or Space. Drop K; smash L. Mouse left click clears toward horizontal click position, right click drops. WASD moves; A/D also steer the shot during contact. The clear, drop and smash buttons work by touch, plus a left-stick on small screens/coarse pointers. Auto footwork is optional; it **does not** hit for you. Wait for the shuttle to come within racket reach.
- First to five points, rally scoring, winner serves; this is a practice rule set, not a full competition officiating simulation. Pause, rematch and Traditional Chinese/English.
## Rebuild / test
Python 3: `python build.py`. Node >=18: `node --test tests/physics.test.cjs tests/game.test.cjs`.
Optional desktop and compact simulated touch: install Playwright with WebKit or point `PW_MODULE` and `PW_WEBKIT` to existing compatible Playwright module/launcher; then `node tests/browser.cjs`.
## Scope
Fixed-step gravity and isotropic quadratic drag approximation; swept net, floor and racket proximity contacts; three ballistic shot types. A tuned three-axis racket hit envelope and shot solver determine launch velocity; not measured six-degree feather rigid-body dynamics, per-string impact, spin or real-world calibrated speeds. 3D silhouettes and venue geometry procedurally authored for this prototype. Characters articulated but not production skinned/cloth simulated. Player and AI only, no networking. No persistent player data yet.
See CHECKPOINT.md for verification and next iteration.
