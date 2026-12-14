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

## Round 2: ecoregional database (first research batch)

The initial coverage is EPA Level III **72 — Interior River Valleys and Hills** (CEC 8.3.2). The library's regional evidence filter distinguishes a taxon explicitly found in [bplant's regional native list](https://bplant.org/search.php?region_id=131&status_type_id=1) from one still awaiting confirmation; lack of a match never means non-native. Regional occurrence does not establish county-level nativity or garden suitability. See [EPA ecoregion boundaries](https://www.epa.gov/eco-research/level-iii-and-iv-ecoregions-continental-united-states).

This batch retains all 54 original profiles and adds 8 woody species (bur oak, swamp white oak, shingle oak, eastern redbud, silver maple, American sycamore, downy serviceberry, black gum). Mature dimensions and soil facts come from the linked extension profiles. Spacing is a preliminary estimate for non-overlapping mature crowns, not a prescribed installation distance; actual spacing depends on site design, rooting area, infrastructure and establishment needs. Unknown numeric sociability is deliberately null. Seasonal bloom descriptions without verified monthly windows stay out of the monthly calendar. The legacy matrix generator is unchanged; the new regional filter applies to the library only, and woody species remain non-addable until the Round 3 placement engine.

Each plant has a research object with region evidence, review status, functional role, optional dimensions and spacing, notes, and a licensed photo array. Existing ratings retain their original provenance. Images are externally hosted, lazy-loaded Wikimedia Commons thumbnails, individually credited with a link to the source and license; missing images remain empty. A photo failure does not prevent access to plant details or attribution.

### Remaining Round 2 research

- [ ] Resolve the 10 regional review-pending taxa, including synonyms and county records.
- [ ] Review the original plants' classification, bloom, habit, and sociability provenance; expand dimension, root, tolerance, host, and propagation data.
- [ ] Extend coverage in researched batches across herbaceous plants, grasses/sedges, ferns, woody plants, vines and spring ephemerals.
- [ ] Add more individually verified photo licenses; consider local optimized copies with attribution.
- [ ] Expand functional roles separately from allocation groups, including accents and spring ephemerals.
- [ ] Add county/Level IV evidence, region-aware generation and enhanced data export.
- [ ] Confirm full accessibility and responsive behavior in browsers before release.

No whole-site descriptions or maps were copied from bplant. Research citations identify the sources of individual factual claims; unresolved fields remain blank or explicitly unverified.

### Round 2 — second research batch

Added 11 regional-native profiles (73 total; 63 explicitly listed native, 10 still pending): four shrubs, two vines and five spring ephemerals. Research links include NC State Extension, Missouri Botanical Garden, Shaw Nature Reserve and Illinois Wildflowers. Plant statuses describe occurrence somewhere in EPA Level III 72, not local county certainty. Seasonal bloom windows are approximate, and existing sociability scores are unchanged; new species remain unrated pending published evidence or defensible research-based estimates. Three further Commons photographs have individual attribution (six images across five species total).

New spring ephemerals have a distinct research role and are excluded from automatic permanent matrix allocation; users can still browse and manually select them as seasonal plants, but the current quantity/grid model cannot represent true interplanting. Dedicated vertical placement, vine supports and summer-dormant overlays are deferred to Round 3. Vine dimensions describe growth on support, not planting distances; spacing remains unspecified. Continue with sedge/grass, prairie and wetland batches, expanded photography, taxonomic verification and regional planner filtering.

### Round 2 — third research batch: matrix and structural grasses

Added 19 species (92 profiles total; 82 listed native in EPA 72 and 10 regional reviews pending): eight sedges, seven grasses, and four low flowering perennials. New tall grasses use the structural allocation group; sedges, shorter grasses and low forbs use the matrix group as a suitable design role, not an assertion of published Prairie Up classification. All regional records link to bplant's native list. Sources include Missouri Botanical Garden, Missouri Department of Conservation, Grow Native!, university extension, USDA Forest Service and the Mt. Cuba sedge trials.

18 of the new species have explicitly labeled research-informed **grouping estimates**, based on documented habits (clumps, patches or colony formation) using the current app's legacy 1–4 scale. They are not published Prairie Up scores and not a measure of invasiveness. Shortbeak sedge remains unrated because references differ on its rhizomatous growth. The existing planner still uses a maximum-rank filter as a simplified spread proxy; true sociability and spreading behaviour need separate controls in the next engine redesign. Flowering windows use regional phenology when available rather than winter persistence of seed heads. Plant spacing is approximate mature garden spread; colony-forming species may extend beyond it. Five individually licensed and attributed photographs bring the gallery to 11 photographs across 10 species.

### Round 2 — fourth research batch: prairie flowering perennials

Added nine species, bringing the library to **101 profiles (91 explicitly listed native in EPA 72; 10 pending)**: prairie coreopsis, rattlesnake master, purple coneflower, prairie blazing star, wild bergamot, compass plant, prairie dock, foxglove beardtongue, and oxeye sunflower. Regional evidence is taxon-specific and links to the appropriate bplant list page. Growing conditions and mature dimensions are sourced from Grow Native!, Missouri Botanical Garden, regional extension and Illinois Wildflowers. No additional photos were verified in this batch; the existing 11 photos are retained.

#### Independent grouping and spreading traits

- Natural grouping (the app's sociability axis): 1 individual accents, 2 small groups, 3 repeated patches, 4 broad colonies. These are **provisional Native Matrix design interpretations**, not published Prairie Up scores or measured frequencies in natural communities.
- Spreading behavior: 1 limited, 2 gradual, 3 active, 4 vigorous. This describes estimated occupation of new space, including vegetative expansion and seed recruitment; it is not invasive-species status, measured rate, mature plant diameter, or a compatibility score.
- Both fields carry their own basis and source links, and either can be unknown. Initial backfill uses earlier habit summaries; all estimates need site-specific review. 25 grouping and 38 spreading estimates remain unknown. Legacy ratings and published examples are preserved unchanged; the linked Prairie Up index itself discusses spread, so a published score is not presented as an independent natural-grouping observation.
- Planner and library have independent grouping and spread filters; the generator filters both and prioritizes lower spread within the selected pools. Existing saved maximum-rank settings migrate to the spreading limit, not the grouping filter. Plant details, mix table and CSV distinguish the axes. The illustrative grid still scatters tiles; actual grouping-aware spatial placement, exact interspecies compatibility, and competitive behavior modeling are deferred.

Next: wetland and rain-garden perennials; then additional trait research, photography and remaining regional verification.

### Round 2 — fifth research batch: wetland and rain-garden perennials

Added twelve species, bringing the collection to **113 profiles (103 listed native in EPA 72; 10 pending)**. Marsh marigold, common boneset, hollow Joe-Pye weed, common sneezeweed, swamp rose mallow, southern blue flag iris, obedient plant, lizard's tail, blue vervain, Culver's root, New England aster, and cup plant. Individual bplant list pages establish regional occurrence; Missouri Botanical Garden, NC State Extension and Illinois Wildflowers support the habitat, size, phenology and growth-habit fields. Hollow Joe-Pye weed is uncommon in Missouri and concentrated toward the southeast; do not assume regional listing is local county occurrence. No new photos were licensed for this batch.

- Explicit soil drainage/water records distinguish moist well-drained soil, temporary wetness, occasional flooding and frequent standing water. Unknown tolerances are not treated as confirmed. Standing-water tolerance does not imply resistance to flowing floodwater, scour or unlimited depth.
- Three new profiles are marked persistent-moisture specialists (marsh marigold, southern blue flag iris, lizard's tail). They are available for manual selection, but require documented consistently moist or frequent standing-water conditions for automatic generation; plans containing them also display a persistent-moisture reminder.
- The garden settings now include an independent drainage/water filter, applying to site matching and automatic generation. The library's separate drainage filter remains available; choices combine with site settings when Match my site is enabled. Existing saved plans default to Any / not sure; CSV now includes the selected drainage pattern. Unknown drainage data is excluded only when a specific documented condition is requested.
- Grouping and spreading estimates remain independent and provisional; four new spreading estimates are intentionally unknown (42 spread and 25 grouping estimates pending across the collection). Vigorous spreading is not a claim of invasiveness.

Next: ferns, additional shaded and woodland plants, remaining regional evidence, root/compatibility and trait research, and separately licensed photos. Hydrology-aware spatial layout and bank-stability modeling remain future work.

### Round 2 — sixth research batch: ferns and woodland perennials

Added sixteen species (nine ferns and seven flowering woodland perennials), bringing the library to **129 profiles (119 regionally listed native in EPA 72; 10 pending)**. New ferns: northern maidenhair, marginal wood, Goldie's wood, ostrich, sensitive, cinnamon, American royal, broad beech, and lowland fragile fern. New flowering perennials: wild ginger, black cohosh, woodland stonecrop, celandine poppy, false Solomon's seal, smooth Solomon's seal, Virginia waterleaf. All use the exact scientific name in bplant's regional list; horticultural sources sometimes use alternate accepted names and different taxonomic treatments, noted in the profiles. Goldie's wood fern and ostrich fern merit county-level range checks before restoration in the St. Louis area. Dimensions and soil conditions are sourced and spacing remains an estimate.

- Ferns now have a distinct functional role and documented evergreen or deciduous habit. The existing Christmas fern was tagged without changing its original legacy rating. There are ten ferns overall, two evergreen.
- Library role filters include Fern and Evergreen fern; flowering filters distinguish non-flowering ferns from a flowering species for which the months are not documented. The seasonal grid shows a text foliage-habit row for ferns instead of implying that they have missing flowers; no foliage-active months or spore dates are invented. CSV includes the foliage habit and functional roles.
- Ostrich fern, sensitive fern and American royal fern join the persistent-moisture specialist group, requiring explicit consistently moist or standing-water conditions for auto-selection. Actual preferences and limitations are in the profiles.
- Natural grouping and expansion are independently estimated; four new spreading estimates remain unverified (46 spread and 25 grouping estimates unknown overall). No new photographs were verified, and the existing 11 licensed photographs are retained.

Next: remaining regional and taxonomic verification, root and competitive behavior research, propagation and licensed photography. Detailed spatial placement and realistic foliage-season models remain future work.

### Round 2 — seventh research batch: regional review, roots and placement

All ten previously pending region records have been reviewed against the four pages of bplant's EPA 72 native list. The collection remains **129 species, 119 exact regional listings, nine exact names not found, one species-level but not variety-level listing**. No exact-listing status was upgraded on broader geography alone. The reviewed profiles carry dated notes and supplemental Missouri flora references, distinguishing nearby county/state observations, uncertain wild occurrence, and taxonomic limits. Absence from bplant is not proof of regional non-nativity. The planner now defaults to exact-listed candidates for automatic generation; users can opt in to the other candidates or add them manually. Existing saved selections remain intact and show an advisory when not exact-listed. The new evidence filter and CSV show the distinction.

Twenty plants have structured, sourced root/underground morphology profiles: fibrous, taproot, rhizomatous, stoloniferous, rootstock/storage structures, or root suckering (multiple labels permitted). Root details, practical placement notes, sources and a library filter are available. Rootstock/storage includes underground stems, corms and fleshy roots; it is not a quantitative root-depth classification. The remaining 109 root profiles are not documented. Eleven previously unknown trait estimates were filled (three grouping, eight spreading); 22 grouping and 38 spread estimates remain unknown. Estimates are site-dependent design interpretations, not measured rates or published ratings.

An optional grouping preview arranges the same scaled tile counts in seeded, connected patches where space allows, with larger target groups for higher sociability and individual tiles for unknown/low sociability. The original shuffled layout remains the default. Grouping is independent of spreading, and the preview does not alter plant quantities or simulate root competition. Exact grouping is not guaranteed in crowded or scaled layouts. Placement notes and spread warnings are practical guidance only; no pairwise compatibility scores, bank stability ratings, root depths or resource partitioning were fabricated.

Verification: 17 automated tests cover earlier functionality plus reviewed regional evidence, opt-in auto-selection, root profiles, CSV and grouped preview count preservation. No new species or licensed photographs were added. County/ecoregion cross-checking, remaining traits, plant interactions and browser accessibility review remain future work.


### Round 2 — ongoing ecological research (root and wildlife block)

At the start of this block, the draft branch contained 75 root profiles, 17 wildlife profiles and 40 seasonal profiles (the earlier batch-seven figures above are historical). This block adds 33 sourced root profiles and 24 wildlife profiles, bringing coverage to **108/129 root profiles, 41/129 wildlife profiles, 40/129 seasonal profiles**. Four existing seasonal records gained additional source-supported descriptions. The EPA 72 evidence remains 119 exact listings, nine names not found, and one species-level-only record. No regional status, species count, legacy rating, photo, or allocation rule was changed.

Research used species-specific Illinois Wildflowers profiles, USDA NRCS propagation and planting guides, USDA Forest Service silvics, and Illinois Extension/INHS. Where a source describes a particular variety or genus, the qualification remains in the record. Root descriptions represent qualitative morphology, not measured root depth, drought resistance, or compatibility. Rhizome presence alone does not imply aggressive spread. Planting notes are design interpretations; wildlife hosts and other benefits are kept distinct. An empty host list means no host was recorded, not proof of absence. Wood betony requires special host consideration. Woody rooting patterns are not inferred from general tree or genus traits.

**Next execution block:** finish research on the 21 undocumented root profiles (especially woody plants, vines, and ambiguous root categories), then continue the remaining 88 wildlife and 89 seasonal profiles. Continue compatibility research without inventing pairwise scores; improve export and filtering for the ecological records, verify licensed photographs, and perform browser/accessibility review. Preserve unknowns, document source gaps, and keep the PR in draft.


### Round 2 — root coverage, wildlife, seasonal records and export (continued)

The database now contains **129/129 root records (128 non-provisional source-supported records and one provisional horticultural record for shining blue star), 97/129 wildlife records, and 53/129 seasonal records**. This block added 21 root records, 56 wildlife records and 13 seasonal records. Regional evidence remains 119 exact bplant listings, nine exact names not found and one species-level-only record. No regional listing, legacy rating, species, photo or allocation rule changed.

The root filter now includes woody branching roots, surface/shallow rooting, and stems that root on soil contact, separately from rhizomes, stolons and root suckers. These are qualitative features, not mutually exclusive categories or standardized depth classes. Some woody records document a specific behavior (e.g. suckering after harvest or surface roots), not the entire architecture. Shining blue star's taproot is explicitly provisional (nursery description, with municipal deep-root description as corroboration); a botanical root description remains to verify. No measured depths, erosion performance or pairwise compatibility scores are inferred. Wildlife records preserve the difference between named hosts, broadly described taxa and other benefits; references from outside EPA 72 do not prove local insect occurrence. Seasonal records are qualitative, not exact monthly foliage schedules.

CSV export now includes named wildlife host relationships, other benefits, seasonal foliage, dormancy, winter interest, growth season, fall color, and distinct references for wildlife and seasonality. Unknowns export blank, not false. New filters automatically expose the added root categories.

Next: independently verify shining blue star root morphology; research the remaining 32 wildlife and 76 seasonal profiles; integrate wildlife and seasonal filters, evidence-based competition guidance, licensed photos, local occurrence, browser and accessibility testing. No merge or deployment.


### Round 2 — wildlife coverage, seasonal backfill, ecological library filters

**129/129 root records, 129/129 wildlife records, 127/129 seasonal records.** The Ohio State Lower Midwest stormwater guide independently documents shining blue star's taproot, removing its provisional root classification. Wildlife now includes 32 additional records; some report only broadly identified, genus-level or incidental wildlife evidence, explicitly qualified, not confirmed species-specific hosts. Seasonal coverage increased by 74 records; each contains at least one documented trait, not a complete year-round calendar. Aromatic aster and yellow pimpernel retain unknown seasonal profiles rather than extrapolating from a cultivar or weak source. Regional evidence remains 119 exact listings, nine exact names not found and one species-level-only record.

Library filters now distinguish named host relationships from other wildlife benefits/context, and seasonal foliage, growth season, dormancy, winter characteristics, fall color and unknowns. Search includes documented wildlife text. Filters are for browsing, not automatic plant selection. No species, regional status, photo, legacy rating or allocation rules changed. No pairwise compatibility scores are inferred.

Next: resolve remaining seasonal evidence gaps; deepen species-specific wildlife records where only broad evidence exists; verify licensed photos and localized occurrence; improve evidence-based competition guidance and browser/accessibility review. No merge or deployment.


### Round 2 — independent grouping and spread estimates; seasonal completion

All **129/129 plants now have at least one seasonal trait, 129/129 grouping estimates and 110/129 spreading estimates**. Added 22 grouping and 19 spreading estimates; 19 spreading estimates remain unknown. Yellow pimpernel's winter leaf loss is documented by Native Plant Trust's botanical trait database. Aromatic aster has documented seasonal dead-stem retention guidance (NC Extension and Illinois Groundwork); winter-green foliage remains unknown. No species, photos, regional statuses, legacy ratings or published examples changed.

Grouping is explicitly a provisional garden-design recommendation (including individual woody or vine placement), not measured sociability, wild-population density, or a published Prairie Up number. Spreading is estimated occupation of new space, not plant width or height, and distinguishes slow clonal growth from seed recruitment. New references include Iowa State woodland restoration and Tallgrass Prairie Center guidance, South Dakota State, Missouri Botanical Garden, NC Extension, Missouri flora, and other species-specific sources. Where information is conflicting or describes only mature crown size, spread remains unknown; early meadow rue has conflicting vegetative-spread evidence recorded explicitly. These estimates can change auto-selection because the existing generator uses spreading and grouping filters, but no allocation algorithm was changed.

The neighbor screen now exposes incompatible documented light/moisture categories and a conservative height-contrast placement reminder when both heights are documented and the shorter species is full-sun-only. This is not a measured interaction or predicted shade model. No quantitative competition scores are assigned.

Next: research remaining 19 unknown spread estimates (particularly woody recruitment and contradictory evidence), verify local occurrence and licensed photographs, deepen wildlife sources, and perform browser/accessibility review. Draft only.


### Round 2 — recruitment evidence, county occurrence and licensed photographs

Added eleven further provisional spreading estimates based on species-specific recruitment evidence, not mature crown width or growth rate. **121/129 spreading estimates; eight remain unknown.** Sources include USDA Forest Service regeneration accounts, USDA NRCS, university Extension profiles, and Canadian status research. Tree recruitment estimates are conditional on appropriate sites and garden timescales; stump resprouting is distinguished from occupation of new space. Early meadow rue's conflicting evidence remains unresolved.

A separate St. Louis area occurrence review covers all ten regional-list exceptions and hollow Joe-Pye weed (11 records). Two have St. Louis County evidence (a historical herbarium voucher and a dated field photograph), four have nearby county collection/field evidence, three have state-only evidence, and two have uncertain occurrence origin. Local occurrence fields record the actual county, evidence caveat, checked date and source links. Historical records, field photographs, seed accessions and cultivated records are not equivalent; none changes the 119 exact EPA 72 listings or the default auto-selection requirement. Local occurrence is now independently filterable in the library and exported with its evidence and sources. Unreviewed plants are not treated as absent. No parcel-level provenance or current population is claimed.

Six additional individually attributed and openly licensed Wikimedia Commons thumbnails (shining blue star, swamp rose mallow, swamp milkweed, black cohosh, buttonbush and blue mistflower) bring the gallery to **17 photos across 16 species**. Source pages, creator, license and actual thumbnail response were verified; external images may still fail independently and these images do not establish regional provenance.

Next: review eight remaining unknown spreading estimates, extend county evidence to the rest of the library, deepen wildlife and competition evidence, add more licensed photographs, and continue accessibility review. No merge or deployment.

Verification: 24 automated tests, Astro type check and production build pass. Static generated HTML contains labelled regional, local occurrence, wildlife and seasonal controls. A Playwright browser smoke test was attempted but Chromium could not launch because its executable is absent in the execution environment; interactive accessibility and image rendering in the built application remain unverified.

### Round 2 — desktop/mobile browser verification and spread review

The project now has a Playwright Chromium suite for desktop and emulated Pixel 7 mobile, with axe-core checks tagged WCAG 2.0, 2.1 and 2.2 A/AA (including WCAG 2.2 AA target size). It exercises site-independent search and regional/local/wildlife/seasonal filters, mix generation and allocation, shuffle and grouping, CSV download, saved settings and clearing, keyboard dialog access and focus return, viewport overflow and the alternate color palette. The first run identified and corrected small legend text contrast, source link target sizes and mobile overflow from a visually hidden table heading. Third-party image requests are blocked for reproducibility; alt text is checked, not remote image delivery. Automated checks do not constitute manual WCAG conformance or physical device testing.

Run locally on Node 22.13+:

```bash
npm ci
npx playwright install chromium
npm test
npm run check
npm run test:e2e
# optional interactive runner
npm run test:e2e:ui
```

The test workflow is read-only and runs unit tests, Astro checking, a production build and browser tests for pull requests to main and Round 2 branch pushes. It uploads the Playwright report, has no deployment step, and is independent of the existing main-only deploy workflow. The test configuration accepts an optional PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH solely for environments that cannot download Playwright's bundled browser.

Reviewed all eight previously unrated spread records. Added two site-dependent provisional assessments (rosy sedge, rank 1, from Mississippi State Extension and Mt. Cuba trials; black tupelo, rank 3, from US Forest Service recruitment/suckering observations after disturbance). **123/129 spread estimates; six remain explicitly unrated, with supporting sources and limitations.** Crown size, growth rate of existing individuals and seed production alone are not treated as spread. Early meadow rue retains conflicting root evidence with both sources recorded. Added historical Franklin County accession records from the Missouri Botanical Garden 2017 Index Seminum for rough and prairie blazing stars: **13 local occurrence reviews (two St. Louis, six nearby, three state-only, two uncertain)**. No exact regional listing was changed (119/129), and there are still 129 plants and 17 licensed photographs across 16 species.

Next: expand species-specific county occurrence and wildlife evidence, verify additional photo licenses, deepen competition/placement evidence, and add further browser coverage for generated states and manual keyboard/screen reader review. Do not merge or deploy.

### Round 2 — historical county inventories and expanded accessibility coverage

County review advanced from 13 to **112/129 species**: **73 St. Louis County**, **34 nearby counties**, three state-only and two origin-uncertain; 17 remain unreviewed. Added 99 matched species from the Missouri Native Plant Society St. Louis Chapter's 2017 site compilations: Babler State Park and Rockwoods Reservation (71 previously unreviewed species), Shaw Nature Reserve (21), Meramec State Park (6), and LaBarque Creek Conservation Area (1). Each added record gives a direct PDF page and the compiler's source caveats. The lists consolidate field observations and natural resource inventories, not individually verified specimens; reports are historical, potentially include managed/restored populations, and do not certify current wild occurrence or provenance. Variety-level listings are used only as evidence at the parent-species level. The prior hollow Joe-Pye weed record now distinguishes the non-wild IPEN XX accession from independent Shaw Nature Reserve checklist evidence; pink poppy mallow remains origin-uncertain despite the additional checklist record. No changes to the 119 exact EPA 72 listings or allocation eligibility. Ninebark remains unrated because the Arkansas account and Acadia introduced-population report disagree about suckering and recruitment. The 123 rated spread estimates, 129 group/root/wildlife/seasonal records, and 17 photos remain unchanged.

Sources: [MONPS St. Louis chapter](https://monativeplants.org/chapters/saint-louis/) and [2017 Plant List Sources methodology](https://monativeplants.org/wp-content/uploads/2014/11/Plant-List-Sources-1.pdf). These are independent of the bplant exact regional list. The library cards now show the local evidence category in addition to the regional category.

CI investigation: both previous hosted runs failed in checkout with a missing remote SHA/ref before dependencies or tests ran. Test workflow now uses the triggering branch explicitly, checks the actual revision against the triggering head SHA, disables persisted credentials, and pins the Linux runner to Ubuntu 24.04. No deployment changes. A branch/ref resolution or repository availability issue may still prevent hosted checkout; the revision guard intentionally fails rather than reporting tests on a different commit.

Browser suite expanded from 8 to 16 cases across desktop/mobile Chromium. New coverage: empty plan and no-match library, keyboard skip link, quantity editing and associated warning, expanded layout text alternative and modal focus, local-evidence cards and source links, and live status feedback. The skip target is focusable and the status region stays mounted for assistive technologies. Axe scans cover these additional states, with no rule exclusions. Automated testing remains distinct from manual assistive-technology validation and remote photo delivery.

Next: remaining 17 county records, species-specific wildlife and photo evidence, deeper competitive placement/propagation guidance, real-device/manual accessibility and CI checkout status. No merge/deploy.

### Round 2 — simplified practical MVP

Scope reset: pause new spreading behavior, wildlife relationship, root/competition, compatibility and detailed occurrence research. Preserve the 129 species and existing research records and source links; retain the research-specific planner APIs for future use. The primary interface no longer presents those advanced fields, filters, warnings or export columns. Existing regional and site-fit choices remain, including explicit wet-site and cultivation limitations. Saved legacy spread preferences cannot influence the simplified generator. Existing saved mixes are not automatically replaced.

The MVP prioritizes bed dimensions and spacing, sunlight, moisture, plant grouping, seasonal bloom, editable quantities, a visual planting layout and a compact CSV export. Plant cards show garden-relevant dimensions, site needs, bloom, grouping, and source-linked regional evidence; the library supports a photo-only filter and one-click reset. Adding a plant adds one individual without reallocating other edited quantities; use Rebalance explicitly when desired. Woody plants and vines remain informational rather than being automatically placed in the herbaceous layout.

Six additional Wikimedia Commons plant photographs (wild bergamot, purple coneflower, cardinal flower, butterfly weed, prairie dropseed and wild columbine) have verified species descriptions, creators, licenses and thumbnail responses. The library now has **23 photos across 22 of 129 species**; missing images are labelled rather than substituted. Attribution and license links are displayed. Image hosting remains external.

CI: the latest two hosted runs failed before tests, because checkout initialized SHA-1 against the SHA-256 repository. The test-only workflow now derives the Git object format from the triggering full SHA and exports GIT_DEFAULT_HASH before checkout; a local SHA-256 initialization check passed. The existing revision guard remains. No deployment workflow changes.

Verification: 26 unit tests, Astro type checking, build and 18 desktop/mobile browser cases (including axe-core scans of primary and interactive states) passed locally, with zero detected axe violations in the scanned states. Browser tests use a deterministic image response rather than checking live third-party delivery; physical devices, screen readers and full WCAG conformance are not yet verified. The hosted workflow must still be checked after pushing.

Next: more verified plant photos, practical spacing and design workflow refinement, and manual/automated accessibility checks; avoid expanding deferred ecological research until explicitly reprioritized. No merge or deploy.

### Round 2 — practical spacing and photography

Added species-level mature height/width for **23 previously undocumented plants**, using 22 Missouri Botanical Garden Plant Finder species profiles and one NC State Extension profile (blue mistflower). This raises recorded dimensions to **98/129 species** and indicative spacing to **96/129**; 31 lack documented dimensions, 33 lack spacing, including two vines deliberately without a ground-grid spacing range. The 23 new spacing ranges use the documented mature breadth as a center-to-center planning proxy, not a source-prescribed installation distance. Existing published spacing, where available, is unchanged. Each new dimensions record links its exact species source.

Eight additional Commons thumbnails: golden Alexander, little bluestem, wild geranium, woodland phlox, great blue lobelia, Christmas fern, rough blazing star (in bud), and purple prairie clover. Verified each Commons species description, creator, license and actual thumbnail response. Coverage is now **31 photographs across 30 species**; external hosting remains a possible point of failure and photographs do not establish local provenance. The app presents missing and failed photos honestly with attribution where recorded.

The plant cards and mix rows now expose indicative spacing. A separate square-grid area estimate sums each documented plant quantity times the lower and upper center-to-center distances squared, excludes unknowns and woody/vines, and displays the known/unknown count alongside the bed area. A concise notice flags when even the lower estimate is larger than the bed; estimates also appear in the MVP CSV. This does not change the existing average-spacing capacity, auto-selection or rebalance logic, and does not compute actual spatial packing, competition or canopy overlaps. The default 96-spot garden can therefore exceed this indicative area, especially with mature large grasses; users may adjust quantities or average spacing explicitly.

Layout improvements: square illustrative tiles, bed dimensions, legend quantities, less empty card whitespace, mobile touch-target padding and photo preview sizing. The diagram remains approximate, and narrow tables/layouts can scroll within their regions. Desktop and 320px mobile screenshots inspected. Deferred ecology data preserved exactly (comparison against preceding database confirmed only the four practical research keys changed). No changes to species count or regional evidence.

Verification: 28/28 unit tests; Astro check zero errors/warnings/hints; production build and 22/22 Playwright desktop/emulated mobile tests passed locally, with zero axe violations in scanned states. New tests verify spacing area, unknown handling, diagram dimensions, 320px page containment and photo failure/recovery. Local alternate Chromium executable used; deterministic image responses do not test real external delivery. Prior hosted runs #5/#6 both passed; this commit's hosted results tracked in the draft PR. No deployment changes.

Next: complete remaining practical species dimensions and photo gaps, improve quantity suggestions using species spacing without silently changing a user's plan, make mobile quantity editing more direct, and conduct manual keyboard/screen-reader and real-device checks. Keep advanced ecological research deferred. Do not merge or deploy.

### Round 2 — complete practical dimension coverage and quantity suggestions

All **129/129 species have source-linked mature height and width**, up from 98: 31 additional profiles from Missouri Botanical Garden Plant Finder (24 species), Ohio State's Lower Midwest stormwater guide, Delaware Nature Society native plant sale catalog, Virginia Ridge and Valley native plant guide, NDSU tree handbook, DuPage Forest Preserve sale catalog, NC State Extension and a variety-specific nursery profile for hairy mountain mint. The nursery source is garden guidance, not a regional occurrence claim. The NC State yellow passionflower height reflects a supported climbing habit. **126/129 have indicative spacing**; three vines intentionally have no center-to-center ground-grid spacing. Carex blanda and hairy mountain mint use published nursery spacing (12–18 and 12–24 inches respectively); other newly recorded distances use mature width as an indicative proxy. Existing data and regional/ecology research were preserved; only the dimensions, spacing/basis, one practical source link, and photos changed.

Six additional verified Commons photographs (hairy beardtongue, palm sedge, pawpaw, zigzag goldenrod, gray dogwood and wingstem), each checked for exact species description, author, reuse license, and actual thumbnail response, bring coverage to **37 photographs across 36 species**. Images are external and do not establish wild provenance; the site retains attribution and failure fallback.

A new explicit species-spacing suggestion reduces current quantities proportionally using square-grid area at the midpoint of each documented spacing range. Integer counts are rounded down and fractional remainders restored where budget permits; no count is increased. It previews per-species changes, zero-count omissions, estimated area and total before applying. Empty plans, missing spacing and plans too small for one plant have no actionable suggestion. It does not silently change an existing plan or pretend to geometrically pack plants; the user may edit quantities afterward. In the initial example 96-square-foot bed the suggestion changes 96 to 25 plants at about 95.5 square feet, but this is not a universal prescription. Applying persists the species quantity mode, uses one illustrative tile per selected plant (scaled above 192) rather than showing contradictory empty average-spacing slots, restores keyboard focus to the suggestion control, and records quantity basis in CSV. Generate/Rebalance still explicitly use the average-spacing method.

Mobile mix rows now reflow into accessible labeled quantity/share/removal controls without horizontal table scrolling at 320px. Native table roles are preserved explicitly across CSS reflow. Layout remains illustrative rather than precisely scaled. Manual screen-reader/device verification remains outstanding.

Verification: 29 unit tests, Astro check zero errors/warnings/hints, production build and 26 desktop/mobile Playwright cases (including focus return, preview/apply/persistence, narrow-screen editing/removal, axe scans) passed locally, including zero detected axe violations in scanned states. Deterministic local image response and alternate Chromium executable; not real image hosting or a comprehensive WCAG audit. Prior hosted jobs #7/#8 passed; latest hosted run status tracked in the draft PR. No merge or deployment.

Next: verified images and accessible design workflow polish, user-selectable dense/standard/wide species spacing assumptions only if useful, planting layout placement and print/export refinements, manual keyboard/screen-reader and physical-device checks. No new advanced ecological research.

### Round 2 — spacing options and printable planting sheet

Species fit now offers closer (lower bound), standard (midpoint, default), and wider (upper bound) assumptions from each species' documented spacing. This is an indicative square-grid area guide, not geometric packing. Previewing a different assumption changes no quantities; applying a nonzero reduction saves the actual applied choice, restores focus and records that choice in the mix summary and CSV. Manual quantity edits remain possible. Older saved species-spacing plans default to midpoint.

A Print plan button opens the system print dialog, with a dedicated print stylesheet and summary of the current bed, illustrative diagram, key, quantities and indicative spacing. The sheet hides interactive controls and library content and uses text labels rather than color alone. Browser print-to-PDF is available through the system print dialog; printed output depends on printer and browser settings. Mobile export controls wrap and have 44px minimum height.

Six additional source-verified Wikimedia Commons photographs (bloodroot, celandine poppy in bud, foxglove beardtongue, northern sea oats, northern maidenhair fern and common blue violet) bring coverage to **43 photos across 42 of 129 species**. Exact file descriptions, author credits, license links, and thumbnail responses verified. Existing research unchanged; advanced ecological features remain deferred. Dimensions still cover 129/129 species, indicative spacing 126/129.

Verification: previous hosted runs #9 and #10 successfully completed all test-only workflow stages. This block passed 30/30 local unit tests, Astro check (0 errors/warnings/hints) and production build (existing large client bundle warning). Added desktop/mobile browser cases for spacing preview, persistence, print trigger, print media and axe scan; local Chromium unavailable after session restart and download blocked (HTTP 403). The hosted workflow for this commit is the verification route; results tracked in the draft PR. Actual printed-page appearance, physical devices and screen-reader testing remain outstanding.

Next: improve photo coverage and print/layout quality, verify the browser workflow and manual accessibility; consider splitting deferred data out of the initial client bundle without deleting it. No merge or deployment.

### Round 2 — faster library, height bands and paper layout

Eight more species have verified, attributed Commons photographs: American beautyberry, aromatic aster (St. Louis-area observation), blue vervain, Canada wild rye, cinnamon fern, common sneezeweed, compass plant and Jacob’s ladder. Verified species descriptions, creators, reuse licenses and thumbnail responses. Coverage is now **51 images across 50 of 129 species**. A data comparison confirms that only photos changed; mature dimension coverage remains 129/129 and indicative spacing 126/129. A photograph does not establish local wild provenance.

The plant library initially renders 12 matching plants, loading 12 more on explicit request. The accessible result count covers the full database; filter/search changes reset the visible group, and keyboard focus moves to the first newly revealed plant. The build projects out four deferred optional research profiles (local occurrence, root, wildlife, seasonal) from the client payload, without changing the authoritative database or existing research functions. The projection is generated by Vite at build/dev time, with tests for data preservation, selection and CSV parity. The main planner bundle went from 516.39 kB (77.20 kB gzip) to 339.19 kB (53.34 kB gzip), about 34% smaller uncompressed and 31% smaller compressed. This is a build-size measurement, not a device/network speed benchmark.

A new optional height-band arrangement uses each species’ maximum documented mature height, placing taller occupied tiles toward the top/back of the illustrative bed while preserving all quantities and unallocated positions. It is mutually exclusive with grouping mode, persists in the browser, carries into the expanded and printed layouts, and disables shuffle while active. It is not measured planting placement, sun modeling, or competition analysis. The printed list now includes key, height and width. The paper diagram rewraps extreme narrow layouts to at most 24 rows, explicitly noting that bed proportions are not to scale; all displayed tiles are retained.

Verification: the preceding hosted workflows #11/#12 both passed (28/28 Playwright, axe scans and report upload). Current changes pass 32/32 unit tests, Astro check (0 errors/warnings/hints), and production build without the previous large-bundle warning. Added six browser cases across desktop/mobile for progressive loading, focus/filter reset, height-mode persistence and print rewrap (34 cases total). Local browser binary unavailable in this environment; hosted test-only workflow is the browser verification route, results recorded in the draft PR. Real-device, screen-reader and actual printed-page checks remain outstanding. No deployment or merge.

Next MVP: continue verified photos, test and refine practical print/layout, and manual accessibility and mobile usability. Preserve deferred ecological research.

Hosted runs #13/#14 caught a WCAG 2.2 target-size regression on the two adjacent layout checkboxes (six axe failures across desktop and mobile; 28 other browser cases passed). Follow-up enlarges each native checkbox to 24 × 24 CSS pixels and gives each label a 44px minimum row. Added explicit target dimension assertions to the height-layout test, retaining the full axe scans. The follow-up workflow verifies the correction; outcomes are in the draft PR.

### Round 2 — interactive placement, mature-height filtering and photography

The simplified MVP scope now explicitly defers further printable-plan, purchasing, installation and advanced ecological work. Existing features and research are preserved; no new deployment work.

Ten new species photographs are verified against exact Commons file descriptions, creator attribution, license and working thumbnail responses: big bluestem, blue grama (photographed at Missouri Botanical Garden), blue wood aster, common boneset, Culver’s root, cup plant, Indiangrass, narrowleaf mountain mint, New England aster and prairie smoke. Coverage is **61 photographs across 60 of 129 species**. Ten new records were added, and the data comparison confirms only those photo arrays changed. Prior mature dimensions (129/129) and indicative spacing (126/129) remain intact. Photos are not regional occurrence evidence.

An optional Customize placement mode lets users select two individual tiles to swap species or move into an unallocated spot. It supports touch/click and a single keyboard tab stop with arrow keys, Home/End, Enter/Space, accessible position/species names and selection/status feedback. Tile targets are at least 44px; horizontal overflow remains contained. The arrangement saves locally, with an explicit reset and automatic invalidation when bed dimensions, mix quantities, seed or layout mode change. Restored tiles are checked against the original preview's exact multiset to prevent invalid quantities/unknown IDs from storage. Manual editing is disabled for scaled previews above 192 positions and when there are no distinct occupied/unoccupied spots to exchange. The layout remains illustrative; it does not compute true coordinates, spacing conflicts or compatibility. Species-specific fit and quantity calculations are unchanged.

New maximum mature height filter uses the upper documented species height, excluding unknown ranges if a limit is chosen. This combines with site, bloom, role, grouping, region and photo filters; reset clears it. No advanced ecological traits added to the primary UI.

Verification: prior hosted runs #15/#16 both passed 34/34 Playwright (with axe scans). This revision passes 34/34 local unit tests, Astro check (zero errors, warnings, hints) and production build. Expanded 40-case hosted browser suite covers keyboard/touch tile swaps, target sizes, quantity preservation, persistence/reset, height filter, scaled preview safeguards and axe scans. Local browser binary is unavailable; hosted workflow results recorded in draft PR. Physical-device, screen-reader and comprehensive WCAG verification remain outstanding. No merge or deployment.

Next: expand source-verified photographs, refine interactive garden placement and filtering/spacing, evaluate MVP readiness and manual accessibility. Continue deferring purchasing, installation, print improvements and advanced ecological research.

Hosted runs #17/#18 caught a label-in-name accessibility issue for editable tiles (38 passed, 2 failed). The follow-up includes each visible plant key (or unallocated dot) at the beginning of its accessible name, retaining row, column and species details. A regression assertion checks every tile label; axe scans remain enabled. The follow-up workflow results are recorded in the draft PR.
