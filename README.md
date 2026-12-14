# Native Matrix Garden Planner

An independent, Lower Midwest native garden planning tool inspired by Prairie Up's naturalistic design principles. Not affiliated with or endorsed by Prairie Up. The 54-species starter catalog includes source references, approximate regional bloom times, proposed design roles, and sociability ratings distinguished from estimates. Confirm local native range and growing conditions before planting.

## Run locally

Requires Node.js 22.13+ and npm.

```sh
npm ci
npm run dev
```

Open the local URL displayed by Astro, including `/native-matrix/`. To verify the project:

```sh
npm test
npm run check
npm run build
npm run preview
```

## Project structure

- `src/pages/index.astro` — accessible static site shell and educational content.
- `src/components/Planner.tsx` — hydrated Preact garden planner, filters, species details, visual grid, seasonal interest calendar, export and browser-local persistence.
- `src/lib/planner.ts` — pure, typed algorithms for site filtering, exact count allocation, species selection, grid representation and safe CSV export.
- `src/data/plants.json` — 54 candidate plant species and source links. Add and validate additional records here. Published ratings, planning estimates, and unverified rankings are distinct.
- `src/styles/global.scss` — responsive Sass styles.
- `tests/planner.test.ts` — Node test runner for data and calculation behavior.
- `.github/workflows/deploy.yml` — automatic static GitHub Pages deployment.

## Publish on GitHub Pages

Configured for the repository `antigrl/native-matrix` and URL `https://antigrl.github.io/native-matrix/`.

1. Create a public repository named `native-matrix` on GitHub.
2. Clone the repository, copy this project's files (including `.github/` and `.gitignore`) into it, then commit and push to `main`. Do not commit `node_modules`, `.astro`, or `dist`.
3. In the repository, open **Settings → Pages**, select **GitHub Actions** as the build and deployment source. Run the workflow manually from the Actions tab if the first push ran before Pages was configured.
4. Verify the deployment in the Actions tab and reach the public URL.

For another repository name or custom domain, update `site` and `base` in `astro.config.mjs`. A user or organization site at `username.github.io` uses base `/` (or omit it).

See https://docs.astro.build/en/guides/deploy/github/ and https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site.

## Data quality and design limits

The library is an initial regional planning dataset, not a county-level native-range checklist. The matrix counts use average square spacing, not optimized botanical placement. Woody plants are searchable but are not automatically included in the herbaceous matrix. Real restoration requires local knowledge and site checks. Wood betony requires host considerations. All saved designs stay in the visitor's browser; no backend or personal seed inventory is included.

Before broad release, validate more species for the target ecoregion, document source/license requirements, refine assumptions about sociability in different habitats, and add a contribution and review policy.

### Soil profiles and accessibility (draft)
- Soil profiles are species-level research summaries with links to university extension, regional botanical and conservation references. Listed conditions may be preferred or tolerated; explicit preferences appear separately. Empty fields are unverified, not intolerance. The moisture filter remains the original three broad categories.
- Soil type is used in automatic plant selection; the library adds independent texture, drainage/water, pH and fertility filters. Library "Match my site" checks sun, moisture and soil type; the separate sociability filter can include any rank, including unranked.
- Colorblind-friendly mode changes role, grid and rank colors, adds patterns to planting tiles and preserves the numeric or text labels. Bloom cells have a non-color indicator, and the display preference is stored locally.
- Planting diagrams, tables and calendars scroll inside their own regions instead of widening the page; the layout can also be expanded in a dialog.
