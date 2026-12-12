# Architecture

The root uses npm workspaces and includes a pnpm workspace definition. Each application owns its entry point, port, page metadata, icon, manifest and build directory. Shared modules use source imports during build. Deploy the resulting static assets on HTTPS or loopback for local preview.

The shell uses hash routes so experiment URLs can be opened on static hosts without a rewrite rule. The typed registry supplies studio and experiment routes, search, status, and related records. Launch the root preview server to reproduce the unified production path structure.

The experiment registry uses stable `studio.experiment` IDs. Parameter schemas drive numeric inputs. Models return independent world-coordinate line geometry, markers, measurements, and optional chart series. Canvas controls viewport scaling and glow. Optional Three.js scenes support orbit, pan and zoom with postprocessing bloom and 2D fallback. The computationally heavier views execute in a dedicated worker. Audio is performed by a separate Web Audio module.

IndexedDB project saves include a schema version and experiment ID. LocalStorage stores favorites, recents, and preview preferences. JSON import validates experiment ID, version and numeric ranges. Origins remain distinct when served on different ports or hosts. Service workers precache each application separately and version cache names by content.

The repository uses CMS-free static deployment. Hash pages carry client-side titles and experiment robots tags. Static prerendering is a future step for deeper search indexing. Engine package boundaries reserved for subsequent phases may contain only package metadata.

Phase 9 adds the asynchronously loaded Scientific Workbench and explicitly mapped versioned fragment transfers. Phase 10 derives static guide pages from the working registry at production build time. Studio service workers include the corresponding guides and leave the nested MATHVERSE worker to its own scope.
