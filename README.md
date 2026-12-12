# AIMER Discovery Studios

Discover the science behind everything.

## Development

Use Node.js 22.12 or newer.

```powershell
npm install
npm run dev:portal
npm run dev -- physics
npm run dev -- portal physics light
npm run build:studio -- physics
npm run build
npm run typecheck
npm run lint
npm run validate
npm run catalogue:generate
npm test
```

The portal uses port 5700. Studios use ports 5701–5719 in the order listed in [the studio registry](catalogue/studios.json). Vite reports a port conflict and exits for that app. Change a port with the matching `APP_PORT_5701` environment variable and update portal links with `VITE_PORT_5701`.

On Windows, `scripts/Start-Aimer.ps1 -Application portal,physics` starts a selection. The individual workspace commands also work, for example `npm run build --workspace @aimer/physics-studio`.

## Static preview and deployment

After building, run `node scripts/serve.mjs` and open [the local portal](http://127.0.0.1:5800/portal/). Publish each app's `dist` directory under `/portal/` or `/studios/<name>-studio/` for unified hosting. Set `VITE_URL_PORTAL` and `VITE_URL_PHYSICS_STUDIO` (and the variables for any other independently hosted studios) at build time to link separate origins. Set `VITE_CANONICAL_URL` per application if its production canonical base is known. Service workers require HTTPS or loopback, and the settings screen reports cache readiness per application.

Run `node tests/browser.mjs` after a full build. The suite uses Playwright Chromium and writes screenshots to `artifacts/screenshots`. Set `PLAYWRIGHT_CHANNEL=msedge` to use a locally installed Edge.

## Reference and data sources

The twenty original designs are in `Mokcup Images/`. The application draws its own artwork and scientific figures. The bundled periodic table uses abridged standard atomic weights from [CIAAW](https://www.ciaaw.org/abridged-atomic-weights.htm). Optical refraction and special-relativity equations are documented by [OpenStax](https://openstax.org/books/university-physics-volume-3/pages/1-3-refraction) and its [relativity chapter](https://openstax.org/books/university-physics-volume-3/pages/5-key-equations).

See the [master plan](docs/MASTER-PLAN.md), [catalogue](docs/EXPERIMENT-CATALOGUE.md), [architecture](docs/ARCHITECTURE.md), and [design system](docs/DESIGN-SYSTEM.md).

For Physics, Light and Spacetime, see the [Phase 2 checkpoint](docs/PHASE-02-IMPLEMENTATION.md). Run `npm run test:phase2` after building to verify the flagship routes and offline execution. Run `node scripts/phase2-progress.mjs` to refresh the machine-readable checkpoint from the verification logs.

For Chemistry, Biology and Quantum, see the [Phase 3 checkpoint](docs/PHASE-03-IMPLEMENTATION.md). Run `npm run test:phase3` after building, and `node scripts/phase3-progress.mjs` to refresh the verification report.

Powered by Indian Servers & AIMER Society.

## Local release checkpoint

See [Phase 9](docs/PHASE-09.md), [Phase 10](docs/PHASE-10.md), the [deployment guide](docs/DEPLOYMENT.md), and the [verification report](docs/TEST-REPORT.md). Run `npm run test:release` for the production browser audit and `npm run release:stage` to prepare the static shared-origin site locally.
