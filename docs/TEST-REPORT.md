# Verification report

Run these commands from the workspace root.

```powershell
npm run lint
npm run validate
npm test
npm audit
npm run build
npm run test:release
npm run test:toolkit
```

Also run `npm run test:browser` and the Phase 2, Phase 3, Phases 4–6 and Phases 7–8 browser suites. The full route audit checks the expected heading and interactive model or planning state. It runs all working routes offline, collects route-ready timings, checks eight dashboard widths, and captures desktop and mobile screenshots. Model tests exercise numerical properties and parameter extremes. The toolkit browser suite exercises the keyframe, PNG, JSON, backup and cross-studio transfer workflow. Separate phase suites cover deeper controls and exports for representative experiments.

Machine-readable release status is in [release-progress.json](../catalogue/release-progress.json). The full browser audit output and screenshots are in `artifacts/release-browser/`. The test scope does not establish all device performance, every feature of every experiment, or deployment readiness at a public origin.

## Final local run

All 20 applications built. All 578 numerical and configuration tests passed. The Chromium audit verified 1,442 routes online, 680 working routes offline and all 160 dashboard viewport checks. All 638 working catalogue guides resolved. The Phase 1–8 regression suites and the Workbench interoperability suite passed. A separate build rooted at a test domain verified the Mathematics sitemap and nested MATHVERSE route without using that domain publicly. The final npm audit reported zero known advisories for this dependency tree.
