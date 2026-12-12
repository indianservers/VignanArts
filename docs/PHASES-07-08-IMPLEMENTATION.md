# AIMER Discovery Studios — Phases 7–8 checkpoint

The four studios contain 114 working catalogue experiments out of the 340 target. The 12 additional laboratory routes are counted separately.

| Studio | Working | Target | Additional labs |
| --- | ---: | ---: | ---: |
| Music | 13 | 80 | 3 |
| Illusion | 10 | 100 | 3 |
| Mathematics | 80 | 80 | 2 |
| AI | 11 | 80 | 4 |

## Delivered workspaces

- **Music Composition Studio** has up to six step-sequenced tracks, a virtual keyboard, synthesized instruments, tempo and meter, mute and solo, pan, volume, waveform and spectrum, local save/load and JSON, MIDI and WAV files. Audio begins with explicit playback or note audition. Rhythm and Tala Builder schedules the main and counter pulses on the Web Audio clock. The Indian Classical Music Laboratory includes all 72 melakarta collections, ten selected janya structures, ten Hindustani thaats and four Western modes. The playback uses simplified equal-tempered tones. [Melakarta reference](https://samagra.kite.kerala.gov.in/files/samagra-resource/uploads/tbookscmq/Class_XI/Music/Music.pdf) · [Hindustani thaats](https://musicsheets.in/thaats)
- **Illusion Playground** includes four adjustable geometric stimuli, physical measurements, adjacent comparison and static image export. The optional line-length test records actual responses and elapsed time. Impossible Geometry Laboratory uses an orbitable, disconnected triangle structure whose alignment changes with the camera.
- **Mathematics Studio** reuses the MATHVERSE codebase from the sibling `Maths Art` directory. Two existing AIMER demonstrations retain their implementation and 78 slots open corresponding computed MATHVERSE workspaces. AIMER keeps its existing IDs and route slugs. Upcoming math placeholder titles were revised to match the mapped experiments. Formula Lab, Art Studio and the latter’s animation workspace remain part of the imported application.
- **Neural Network Builder** trains a seeded classifier with up to three hidden layers using mini-batch gradient descent and binary cross-entropy. The displayed loss, validation accuracy, confusion matrix, decision boundary and gradient readout come from executed training. The Computer Vision Laboratory applies local pixel and kernel operations. Transformer Explorer tokenizes a short sequence and computes two small attention heads, configurable masks and sampling over fixed untrained weights. The grid-world replay comes from a seeded Q-table trained with actual rewards.

## Open work

- Complete the remaining 226 planned experiments. The categories and dashboards still differ from the reference designs, especially the hero artwork, detailed category previews and specialized panel layout.
- Extend composition to a piano roll, arbitrary note lengths, editable ADSR and effects. Expand janya and Hindustani raga coverage, swara practice, comparison and authentic-performance context. The existing raga browser presents pitch structures and short listening prompts.
- Expand impossible geometry past the triangle and add the remaining perception tasks, creator controls, and animation export coverage.
- Add a direct handoff from the current AIMER Cosmic Motion Lab to the integrated Art Studio. The imported MATHVERSE creative workspaces already support their own planetary experiments.
- Extend AI to multiple optimizers and losses, additional learning algorithms, webcam and CNN workspaces, and hand-placed grid-world obstacles and editable rewards. Current training uses small educational datasets. The transformer weights are fixed and untrained.

## Verification

The verification run covers all 126 working experiment and builder routes online and offline, four mobile workspaces, Music composition save and reload, MIDI and WAV output, measured illusion responses, computed AI training and local vision output. Previous Phase 1–6 browser suites also passed after the shared cache generator was corrected. The generator reads the emitted production assets, because the earlier build hook could record a CSS-only chunk that Vite later removed.

The local preview for this checkpoint uses port 5801. Browser storage is origin-specific, so this preview and the earlier preview on port 5800 have separate local projects. JSON export and import are available for moving supported project formats between them.

## Rebuild and resume

Run `node scripts/import-mathverse.mjs "../Maths Art"` to refresh the included MATHVERSE snapshot. The integration builds a temporary copy and leaves the original project in place. The deploy root for the nested snapshot is `/studios/mathematics-studio/mathverse/`. On a static host, configure under that path an SPA fallback to its own `index.html` for extensionless deep links. The local preview server already provides this fallback. MATHVERSE stores its projects and offline cache under its own application keys. Visit the embedded workspace online once to activate its offline cache.

Build and serve with `npm run build` and `npm run preview`. Run `npm run lint`, `npm run validate`, `npm test` and `npm run test:phases-07-08`. The per-studio verification and restart status are in [phases-07-08-progress.json](../catalogue/phases-07-08-progress.json).
