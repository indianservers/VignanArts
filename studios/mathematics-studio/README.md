# Mathematics Studio

Run `npm run dev --workspace @aimer/mathematics-studio` from the root. The default port is 5713. Build with `npm run build --workspace @aimer/mathematics-studio` and publish this application's `dist` directory on a static HTTPS host.

## Math Universe integration

The neighboring `Math Universe Visualizations` project contains polar-graph examples in `src/graph-studio/GraphExamplesGallery.tsx` and a polar lesson preset in `src/modules/lessons/presets/graphVisualPresets.ts`. It remains a separate project. Its rich graph and learning modules can plug into this studio through the experiment model interface. Start with the settings and polar evaluator, then map its sampled Cartesian points to the existing Canvas and chart outputs. The Phase 1 rose uses a cosine phase convention. Match the phase before comparing samples with the existing sine preset.

Keep Planetary Curve Stitching behind the same model interface. For any version later shared with Math Universe, validate epoch, angles, units, sampling cadence and Earth–Venus repeat behavior before moving the implementation. Phase 1 continues to run independently when the neighboring project is absent.
