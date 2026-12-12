# Deployment

Use Node.js 22 or later to build. The resulting applications are static files.

```powershell
npm ci
npm run validate
npm run build
npm run release:stage
```

The staging command prints a versioned folder under `artifacts/static-release/`. Publish that directory for a shared-origin deployment. It contains a redirecting root, the portal at `/portal/` and 19 studio folders under `/studios/`. Nothing is uploaded by the staging command.

For an independent deployment, build just the target workspace and publish its `dist` directory.

```powershell
$env:VITE_CANONICAL_URL='https://physics.example.org/'
$env:VITE_URL_PORTAL='https://learn.example.org/'
npm run build:studio -- physics
```

Configure the `VITE_URL_<STUDIO_SLUG>` variables for all independently hosted apps the deployment links to. Use the uppercase slug with hyphens replaced by underscores, such as `VITE_URL_MATHEMATICS_STUDIO`. For shared-origin production, build each application with its own canonical base if you want production sitemaps. Configure real domains before publishing.

| Host | Publish | Routing and cache |
| --- | --- | --- |
| Netlify | Shared staged folder or individual `dist` | Generated `_headers`. The shared package includes the MATHVERSE fallback in `_redirects`. |
| Cloudflare Pages | Shared staged folder or individual `dist` | Use the generated `_headers` and configure the nested MATHVERSE fallback, preserving direct static asset resolution. |
| Vercel | Shared staged folder or individual `dist` | Apply the generated sample `vercel.json` at the deployment root. |
| Standard static hosting | Generated files | Enable directory index routing and the MATHVERSE extensionless-route fallback. Serve the files over HTTPS. |

MATHVERSE uses a nested `mathverse/` SPA. Routes without extensions under that path should resolve to `mathverse/index.html` while asset and worker files resolve normally. An independent Mathematics build relocates its imported MATHVERSE assets using `VITE_CANONICAL_URL`. For shared-origin hosting the default mount is `/studios/mathematics-studio/mathverse/`.

Use Brotli or gzip for HTML, JavaScript, CSS, JSON, XML and SVG. Use long-lived immutable caching for hashed assets and revalidation for HTML and service workers. Keep the MIME type for JavaScript and manifest files. Each app registers a worker only within its own scope. The nested MATHVERSE workshop confirms offline readiness separately.

Verify links, canonical metadata and sitemaps on the actual deployment domain. Existing interactive URLs use fragments. The `guide/` and `learn/` paths supply indexable pages, written to disk at build time. No public deployment has been authorized or made.
