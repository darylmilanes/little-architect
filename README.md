# Little Architect v1.5

Free Build is an offline construction playground. Serve this directory over HTTPS or localhost. No backend, accounts or analytics. Uses Matter.js 0.20.0 (see Matter-LICENSE.txt).

Tap a piece or drag it onto the grid. Tap a placed piece to edit it. Drag empty space to pan, pinch to zoom. Test runs a temporary physics simulation. Build restores your layout. Save projects on this device, or download a PNG snapshot. Clearing site data removes saved projects.


## Learn with Archie

Open the menu and choose Learn with Archie. Select any of ten projects. Drag each piece onto the dashed shape or tap the matching piece and then the outline. Hint selects the right piece. Test a finished design with gravity, replay it or pick another project.

Each placement saves progress locally. Return through Projects or the menu to resume. Guided builds leave your Free Build draft untouched. Progress stays in this browser and can be lost if site data is cleared.

## Challenge Yourself

Pick any of 15 challenges from the menu. Use all pieces shown in the tray. Tap Hint for help and Test to check the design under gravity. A piece shifting more than five world units from its starting position fails the stability check. Each small grid interval is 20 units. The challenge list tracks drafts, completed goals and six badges on this device.

Touch dragging lifts the preview above your finger. Follow the dotted line and release when the preview is in position. Guided projects also support tapping a piece and then its outline.

## Physics Lab

Tap Lab in Free Build or after finishing a guided project. Choose wind, earthquake, gravity, weight or impact. Adjust the sliders and run a six-second experiment. Loads are measured relative to a single square block. These are simplified game simulations.

Use Pause, Replay and the speed selector to inspect the recorded motion at normal, half or quarter speed. Replay during a run plays the portion recorded so far. Adjust starts a fresh test from the original design. Build restores your pieces. Experiments are temporary and do not change challenge scoring.

## Advanced Construction

In Free Build tap Wood to select a material for new pieces. Select a piece and tap Join to change its material or pick a joint and tap another piece. Choosing a new joint for the same pair replaces the old one. Delete a piece to remove its connections, or disconnect it via Join. Copy creates an unconnected piece.

Fixed joints keep a rigid relative pose. Hinges pivot at the midpoint or at a wheel axle. Ropes allow 12% slack. Breakable joints open when their anchors separate under strain. Build restores all joints. Try the rolling cart under Impact in Physics Lab.

Refresh checks the public GitHub main commit, downloads the app files from the deployed site without the browser HTTP cache and verifies their Git blob IDs before switching offline caches. If Pages is behind or GitHub is unavailable, retry later. Refresh leaves local saves, badges and drafts alone.

## Discover and Learn

Open Learning Center to compare two settings in each of ten mini experiments. Run both, answer Archie's question and collect discoveries. These simplified illustrations are independent of your construction. Progress stays on your device.

Export project downloads the current build as an editable .little-architect.json file. You can also export saved projects from My Creations. Import project validates a file and adds a new gallery copy without overwriting your draft. Transfer includes geometry, materials and joints, excluding achievements and personal progress. Limits are 1,000 pieces, 3,000 connections, 2 MB and coordinates up to 100,000 units from the origin.
