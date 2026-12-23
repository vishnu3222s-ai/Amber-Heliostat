# G1474: Amber Heliostat

A dependency-free, keyboard-and-mouse HTML5 Canvas optics puzzle. Reposition
track-driven heliostats and rotate their mirrors to reflect sunlight into
moving collectors. Keep every receiver illuminated until the beam-hold
countdown finishes, while the finale's waterline rises and resin drops can
temporarily jam a mount.

## Run locally

Open this folder in VS Code and start it with the **Live Server** extension
(right-click `index.html` and choose **Open with Live Server**). The game uses
native ES modules, so it must be served over HTTP rather than opened as a
`file://` URL. Alternatively, run `python -m http.server 8080` from this
directory and open `http://localhost:8080`.

No build step, package installation, network connection, or external asset is
required.

## How to play

1. Choose **Begin expedition**, then select a field assignment.
2. Click a mirror mount in the cavern to select it.
3. Use **A / D** (or **Left / Right**) to move it along its track.
4. Use **W / S** (or **Up / Down**) to rotate the mirror and steer the
   reflected beam. The active beam is mint when it reaches its assigned
   collector.
5. Illuminate every collector at the same time. The beam-hold timer counts
   down only while all receivers are lit. Realign mirrors when a moving
   collector slips out of the beam.
6. Finish before the cave deadline. In the finale, the water rises in steps
   every ten seconds; underwater levers still work, but more slowly. Falling
   amber resin can lock a mirror for a short time.

### Keyboard

| Key | Action |
| --- | --- |
| A / D or Left / Right | Move the selected mirror along its track |
| W / S or Up / Down | Rotate the selected mirror |
| Space | Pause or resume |
| R | Restart the current assignment |
| Escape | Return to the title screen |
| Mouse click | Select a mirror mount |

### Assignments

- **Amber Cavern Tutorial** — one moving collector, two heliostat mounts on
  separate tracks, no water or resin hazards.
- **Amber Heliostat Finale** — two independently moving collectors, faster
  controls, rising water, submerged control levers, and falling hardening
  resin.

Sound effects are synthesized locally with the Web Audio API and are off
until enabled in the control panel.

## Project layout

- `src/game.js` — animation loop, scene rendering, state, win/loss conditions
- `src/levels.js` — level geometry and gameplay tuning
- `src/entities/` — mirror mounts and moving collectors
- `src/systems/` — controls, reflection, collision, water, hazards, and audio
- `src/hud.js` — live mission telemetry
- `src/main.js` — menus and interface event wiring
- `styles.css`, `index.html` — responsive interface and screens

## Development milestones

1. Initialize the local, dependency-free HTML project.
2. Establish the responsive interface and canvas stage.
3. Define shared level geometry and mission parameters.
4. Build the cavern scene and ambient crystal effects.
5. Implement track-mounted heliostat entities.
6. Add selectable mirror mounts and keyboard input.
7. Calculate specular reflection vectors.
8. Add ray-to-collector collision detection.
9. Animate moving solar collectors.
10. Track receiver illumination and beam quality state.
11. Add the tutorial assignment and its two-node setup.
12. Add the two-collector finale assignment.
13. Implement the rising-water cycle and submerged levers.
14. Add resin warnings, falling drips, and temporary mount jams.
15. Build live mission telemetry and progress display.
16. Add synthesized sound effects and the sound toggle.
17. Add title, instructions, level-select, and pause screens.
18. Add victory, timeout, and restart flows.
19. Verify keyboard, mouse, responsive scaling, and level resets.
20. Optimize the animation loop and document local play.
