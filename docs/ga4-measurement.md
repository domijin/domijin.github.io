# GA4 measurement runbook (`domij.info`)

Status when written (6 December 2026): the tracking described here is edited and locally checked only. It is not committed, deployed or verified on the live site, and no data for these events exists yet.

This note records the GA4 measurement setup for `https://domij.info` (web stream measurement ID `G-MWRTXBB8DD`), what the custom events mean, what still requires manual configuration in GA4 Admin, and how to verify and read the data.

## Purpose

The measurement taxonomy is designed to answer four practical questions without collecting free text, query strings, or personal data:

1. **Deep reading:** Which essays are read substantially rather than opened and bounced, in which language (`en` or `zh`), and how long readers take to reach the reading threshold?
2. **External follows and correspondence:** Which placements drive clicks to the author’s Substack, GitHub and LinkedIn, clicks on external original-publication links, and clicks on `mailto:` contact links? Originals hosted on `domij.info` itself (three blog pieces and the dissertation) are internal links and are not counted as attribution clicks.
3. **Interactive figures and navigation:** How visitors use the astrophysical globular-cluster simulation, the Euclidean wormhole explorer, the `/knowledge/` boundary sandbox (and whether browser-local embedding/LLM models succeed or fall back), the 3D writings/projects map, and the suggested reading paths.
4. **Visible machine-readable links:** How often human visitors click visible links to `/llms.txt`, `/llms-full.txt`, or `/agent-context.json`.

> [!NOTE]
> Automated agent, LLM, and crawler (non-JavaScript) fetches of `llms.txt`, `llms-full.txt`, and `agent-context.json` **cannot** be measured on bare GitHub Pages, which neither executes client scripts on raw text/JSON requests nor exposes HTTP server logs. `machine_file_link_click` measures human visitors clicking visible links in a browser only.

## Event taxonomy

Fifteen custom events are permitted. The Next.js helper ([`analytics.ts`](../green-app/src/lib/analytics.ts)) enforces a per-event parameter allow-list (`EVENT_PARAMS`) for all fifteen; the static-page script ([`analytics.js`](../analytics.js)) sends only the seven that apply to static pages, with the same allow-list for those, and require string values to match `SAFE_VALUE = /^[A-Za-z0-9._+-]{1,100}$/`. Any value containing spaces, `?`, `@`, `/`, `:`, or exceeding 100 characters is dropped before calling `gtag()`.

| Event | Parameters & allowed values | Trigger condition | Where wired |
| :--- | :--- | :--- | :--- |
| `article_read` | `article_slug` (safe slug, `<= 100` chars); `collection` (`substack`, `medium`, `blog`, `research`, `soar`, `github`); `lang` (`en`, `zh`); `engaged_bucket` (`45-120`, `120-300`, `300+`) | Fires once per page view (per essay + language in the in-app reader, or once per static page load) when `>= 75%` of the article body is scrolled (or fits in the viewport) **and** `>= 45 s` of visible-tab time (`visibilityState === "visible"`) has elapsed. `engaged_bucket` records the visible-tab time when both thresholds were first met, not total dwell. | Next.js in-app reader ([`GreenExperience.tsx`](../green-app/src/components/GreenExperience.tsx)); static `articles/` pages ([`analytics.js`](../analytics.js)) |
| `attribution_click` | `article_slug` (safe slug); `link_domain` (lowercase hostname) | Click (or middle-click `auxclick`) on an external link inside `footer.colophon` on a static article page, or on the in-app reader’s “Originally published on” link. A `mailto:` link inside a colophon emits `contact_click`, not `attribution_click`. | Next.js ([`AnalyticsLinkTracker.tsx`](../green-app/src/components/AnalyticsLinkTracker.tsx), [`GreenExperience.tsx`](../green-app/src/components/GreenExperience.tsx)); static `articles/` pages ([`analytics.js`](../analytics.js)) |
| `profile_click` | `destination` (`substack`, `github`, `linkedin`); `placement` (`data-ga-placement`, nearest `header`/`nav`/`footer`/`aside`, nearest `section[id]`, or `page`) | Click (or `auxclick`) on any link to the author’s Substack (any URL on `domijin.substack.com`, including individual posts outside a colophon), GitHub (`github.com/domijin` and its repositories) or LinkedIn (`linkedin.com/in/domijin`). It measures follows to these destinations, not visits to the profile pages alone. Links to other authors’ accounts are ignored. | Next.js ([`AnalyticsLinkTracker.tsx`](../green-app/src/components/AnalyticsLinkTracker.tsx)); static `articles/` pages ([`analytics.js`](../analytics.js)) |
| `contact_click` | `placement` (`data-ga-placement`, landmark, `section[id]`, or `page`) | Click (or `auxclick`) on any `mailto:` link, including inside a colophon. The e-mail address itself is never sent. | Next.js ([`AnalyticsLinkTracker.tsx`](../green-app/src/components/AnalyticsLinkTracker.tsx)); static `articles/` pages ([`analytics.js`](../analytics.js)) |
| `reader_path_next` | `from_slug`: inside the in-app reader, the slug of the essay being read; on the home reading-paths panel, `path.<id>` (for example `path.back-an-idea`) whenever a path is selected, otherwise the slug of the most recently opened essay; `to_slug` (essay slug) | Click (or `auxclick`) on a **suggested next piece** link only (not the sequential “Next Post” button inside the in-app reader). | Next.js ([`ReaderPaths.tsx`](../green-app/src/components/ReaderPaths.tsx), [`GreenExperience.tsx`](../green-app/src/components/GreenExperience.tsx)) |
| `wormhole_figure_interact` | `control` (`regime`, `connect`, `rotate`, `reset`, `sector`); `regime` (`lorentzian`, `euclidean`, `ads_btz`, `ensemble_ds`) | Once per control per page view (`trackOnce`) when interacting with the wormhole explorer. | Next.js (`/wormholes/`, [`WormholeExplorer.tsx`](../green-app/src/components/WormholeExplorer.tsx)) |
| `cluster_figure_interact` | `control` (`play`, `pause`, `speed`); `speed` (number: `0.25`, `1`, `4`) | Once per control (and per speed value) per page view (`trackOnce`) on the globular cluster simulation. | Next.js (`/cluster/` and home section, [`GlobularClusterSimulation.tsx`](../green-app/src/components/GlobularClusterSimulation.tsx)) |
| `knowledge_map_interact` | `action` (`select_node`, `open_essay`, `open_repository`); `node_type` (`writing`, `project`); `node_slug` (safe slug) | Selecting a writing or project node on the 3D map, or opening an essay from the map/inspector. `open_repository` is wired for projects without a local mirror, but is currently unreachable because every project has a `localMirrorUrl`. | Next.js ([`ConstellationCanvas.tsx`](../green-app/src/components/ConstellationCanvas.tsx), [`GreenExperience.tsx`](../green-app/src/components/GreenExperience.tsx)) |
| `knowledge_model_mode` | `mode` (`lexical`, `embedding`, `generated`); `outcome` (`started`, `ready`, `failed`, `declined`) | Once per `(mode, outcome)` per page view (`trackOnce`) on `/knowledge/`. `lexical` / `ready` is sent when the embedding model fails to load and the page serves keyword matches. `declined` is reserved and currently never sent (no decline control exists). | Next.js (`/knowledge/`, [`page.tsx`](../green-app/src/app/knowledge/page.tsx)) |
| `machine_file_link_click` | `file` (`llms.txt`, `llms-full.txt`, `agent-context.json`) | Human click (or `auxclick`) on a visible same-origin or `domij.info` link to one of the three discovery files. | Next.js ([`AnalyticsLinkTracker.tsx`](../green-app/src/components/AnalyticsLinkTracker.tsx)); static `articles/` pages ([`analytics.js`](../analytics.js)) |
| `essay_open` | `article_slug`, `collection`, `lang` | An essay opens in the home-page reader, including through “Next Post” and suggestions. | Next.js ([`GreenExperience.tsx`](../green-app/src/components/GreenExperience.tsx)) |
| `letter_interact` | `control` (`listen`, `listen_end`, `full_letter`); `lang` (`en`, `zh`; not sent with `full_letter`) | Once per control per page view: Listen pressed; narration heard to the end; the full letter filling the middle of a visible window for ten seconds. | Next.js ([`Opening.tsx`](../green-app/src/components/Opening.tsx), [`UnfoldingLetter.tsx`](../green-app/src/components/UnfoldingLetter.tsx)) |
| `work_map_interact` | `action` (`select_territory`, `open_work`); `node_type` (`territory` or the entry’s kind); `node_slug` (territory or catalogue id) | Choosing a territory, or opening an entry from the opening’s work map. Search text is never sent. | Next.js ([`WorkMap.tsx`](../green-app/src/components/WorkMap.tsx)) |
| `project_click` | `node_slug` (card id); `action` (`open`, `connect_agent`, `watch_live`, `read_script`, `visit_community`, `open_lab`, `jump`) | Any link on a project card, its jump link at the top of the page, or the SOAR case-study link. | `/projects/` ([`analytics.js`](../analytics.js)) |
| `project_video` | `node_slug` (card id); `action` (`play`, `complete`) | First play and first completion of each walkthrough per page view. | `/projects/` ([`analytics.js`](../analytics.js)) |

**Known slug length limit:** Because `SAFE_VALUE` caps strings at 100 characters, the 110-character Medium slug `the-future-of-advertising-moving-beyond-relevance-to-demand-profiling-and-dynamic-personalization-5f4ccc03697c` fails validation and has `article_slug` / `to_slug` / `from_slug` / `node_slug` omitted if referenced.

## GA4 Admin steps for the owner

Code in this repository cannot modify GA4 Admin settings. Complete these steps manually in the GA4 property owning stream `G-MWRTXBB8DD`:

The five events added on 2026-12-27 reuse dimensions already registered below, so they need no Admin step.

1. **Register custom dimensions (done 2026-12-11, via the Admin API):** all 17 event-scoped dimensions below now exist, verified by listing them back. `speed` is registered as a dimension, not a metric. Under *Admin → Data display → Custom definitions*, the event-scoped custom dimensions for each parameter are:
   - `article_slug`, `collection`, `lang`, `engaged_bucket`
   - `destination`, `placement` (`link_domain` needs no registration: GA4 maps it to the built-in *Link domain* dimension, `linkDomain` in the Data API)
   - `from_slug`, `to_slug`
   - `control`, `regime`, `speed` *(decide whether to register `speed` as an event-scoped custom dimension for discrete `0.25` / `1` / `4` breakdowns or as an event-scoped custom metric)*
   - `action`, `node_type`, `node_slug`
   - `mode`, `outcome`, `file`
2. **Mark key events (done 2026-12-11, via the Admin API):** `article_read`, `profile_click` and `contact_click` are key events, each counted once per event. `purchase` is a GA4 default key event that the API reports as not deletable; it was left alone because the stock app shares this stream.
3. **Filter internal traffic (done by hand 2026-12-11; not readable through the API, so not independently verified):** Under *Admin → Data streams → Web stream → Configure tag settings → Define internal traffic*, add a rule for the owner’s IP address(es), then test and activate the *Internal Traffic* filter under *Admin → Data collection and modification → Data filters* (the menu was previously called *Data settings*). Activate the *Developer traffic* filter as well, so `?ga_debug=1` test sessions are excluded from standard reports and key events.
   An IP rule misses mobile networks, so each of the owner’s browsers should also open `https://domij.info/privacy/?ga_optout=1` once ([`ga-optout.js`](../green-app/public/ga-optout.js), added 2026-12-27). It covers domij.info and stock.domij.info. Safari, and every browser on iOS, may forget the choice after about seven days without a visit; `?ga_optout=0` turns counting back on.
4. **Unwanted referrals (`checkout.stripe.com` added by hand 2026-12-11; not independently verified):** Review *Configure tag settings → List unwanted referrals* if self-referrals or preview domains appear in acquisition reports.
5. **Separate `stock.domij.info` traffic:** The subdomain `stock.domij.info` (maintained outside this repository) shares measurement ID `G-MWRTXBB8DD`. Filter or segment reports on `hostName` equal to `domij.info` or `www.domij.info`, and consider adding a hostname-based comparison or Exploration segment in the GA4 UI.
6. **Review Enhanced Measurement:** GA4’s automatic Enhanced Measurement events (outbound `click`, `file_download`, `scroll`, `page_view`) and automatic `page_location` parameters can still record full URLs including query strings. The no-query-string rule applies only to the fifteen custom events above. Decide under *Data streams → Enhanced measurement* whether to keep or disable the automatic outbound-click and file-download events.

> **Google Signals:** it was `DISABLED` when read on 2026-12-11, `ENABLED` later that day after the by-hand Admin work, and was turned off again by the owner the same day; the Admin API read `GOOGLE_SIGNALS_DISABLED` afterwards. The privacy plan keeps it off (*Admin → Data collection and modification → Data collection → Google signals*).
> **Token scopes:** the Admin API steps above used a one-off `analytics.edit` consent that was revoked afterwards. Reading reports needs only the read-only sign-in, which Google expires after 7 days while the OAuth app is in Testing mode.

## Consent (owner decision, not implemented)

Consent Mode v2 default-denied behaviour for EU/UK visitors is **not implemented**.

- **Why it is left open:** Region-scoped `gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', region: [...] })` before `gtag('config', 'G-MWRTXBB8DD')` can be added to the Next.js layout and `scripts/add-ga4.py` without breaking the static export. However, without a consent banner (visible UI and copy requiring the owner’s own wording), EU/UK visitors would never be able to grant consent, removing most of that traffic from standard reports (GA4 behavioural modelling requires daily event-volume thresholds that a personal site may not meet).
- **What implementing it would touch:** [`layout.tsx`](../green-app/src/app/layout.tsx), [`add-ga4.py`](../scripts/add-ga4.py), [`working-draft.html`](../scripts/templates/working-draft.html), the static HTML pages under `articles/`, and a client-side consent banner if interactive opt-in is desired.

## Deployment and coverage

- **Root `analytics.js`:** [`analytics.js`](../analytics.js) is a hand-maintained file at the repository root. It survives `./scripts/blue-green-deploy.sh promote-green`, which deletes only `_next`, `404`, `404.html` and `index.txt` before copying the new export over the root (the export contains no `analytics.js`). Commit `analytics.js` together with all 37 tagged HTML files under `articles/` (`36` article pages and `articles/index.html`).
- **Next.js events need a release:** the wormhole, cluster, map, knowledge-model and reader events, and the profile/contact/machine-file clicks on Next.js pages, live in the Next.js bundle. They reach the site only through `./scripts/blue-green-deploy.sh promote-green` followed by a commit and push; committing the source files alone changes nothing on `domij.info`.
- **Standalone pages (added 2026-12-27):** `/projects/`, `/projects/soar-finance/`, `/psa-videos/`, `/privacy/`, `/terms/`, the two `beta/` pages and the design exercise under `docs/` are hand-written pages outside `articles/`, and were untracked until this date, so earlier visits to them are missing from GA4. They are listed in [`analytics-standalone.txt`](../scripts/data/analytics-standalone.txt), which `scripts/add-ga4.py` tags and `scripts/check-ga4-static.mjs` checks. They record page views and link clicks. `article_read` fires only under `/articles/<collection>/`, because project cards are also `<article>` elements.
- **`scripts/add-ga4.py`:** [`add-ga4.py`](../scripts/add-ga4.py) is idempotent—it adds the `gtag.js` snippet where missing and `<script defer src="/analytics.js"></script>` where missing—and is **not** invoked by [`blue-green-deploy.sh`](../scripts/blue-green-deploy.sh). Run `python3 scripts/add-ga4.py` manually after adding or re-rendering static articles. The draft template [`working-draft.html`](../scripts/templates/working-draft.html) now includes the `/analytics.js` tag, so re-rendered Open Learning pages keep it.
- **Article integrity check:** Run `python3 scripts/verify-articles.py` after regenerating or tagging static articles.
- **Legacy Pelican pages:** Legacy pages such as `pages/about-me.html` and root `*.html` files load `gtag.js` (`G-MWRTXBB8DD`) for page views, but do **not** load `/analytics.js`, so `profile_click` and `contact_click` are not recorded there (open decision whether to extend `/analytics.js` to them).
- **Redirect pages are deliberately untracked.** The five `pdfs/*.html` pages forward at once and drew almost only automated visits; tagging them would count those visits again.
- **SOAR pages are deliberately untracked.** The six `articles/soar/*.html` pages were unlisted (removed from the articles index, `llms.txt` and `sitemap.xml`) and are reachable by direct link only, so they carry neither the GA4 tag nor `/analytics.js`. `scripts/data/analytics-excluded.txt` lists the excluded prefixes: `scripts/add-ga4.py` never tags them and `scripts/verify-articles.py` fails if a tag appears there. The `soar` collection value in `analytics.js` is kept only so a future, deliberately listed SOAR page works once its prefix is removed from that list.

## Verification

### Local checks

Run the local verification scripts before deploying. They block Google and model CDN hosts at the network layer and assert directly on `window.dataLayer`:

1. Helper unit checks:
   ```bash
   node scripts/check-analytics-helper.mjs
   ```
2. Build a fresh static export in `green-app/` for the Next.js browser checks:
   ```bash
   (cd green-app && NEXT_BASE_PATH='' npx next build)
   ```
3. Next.js page and interaction checks:
   ```bash
   node scripts/check-ga4-next.mjs
   node scripts/check-ga4-knowledge.mjs
   ```
4. Static `articles/` checks against `/analytics.js`:
   ```bash
   node scripts/check-ga4-static.mjs
   ```

### Post-deployment DebugView

Once deployed:

1. Open target routes with `?ga_debug=1` (for example `https://domij.info/?ga_debug=1`, `https://domij.info/knowledge/?ga_debug=1`, and an article URL with `?ga_debug=1`).
2. Perform each interaction (including scrolling `>= 75%` of an article body and keeping the tab visible for `>= 45 s`).
3. Confirm the event names and parameters appear in **GA4 Admin → DebugView**.
4. Note that custom dimensions only populate standard GA4 reports for events collected **after** those dimensions are registered in GA4 Admin, and standard report processing can lag by 24–48 hours.

## Weekly digest

Run [`ga4-weekly-digest.py`](../scripts/ga4-weekly-digest.py) to fetch a read-only summary for `domij.info` and `www.domij.info` via `uv run ~/.config/domij-ga4/ga4.py report <body.json>`:

```bash
# Inspect generated runReport payloads without calling the API
python3 scripts/ga4-weekly-digest.py --dry-run

# Default range: last 7 complete days (7daysAgo to yesterday)
python3 scripts/ga4-weekly-digest.py

# Explicit range and JSON output
python3 scripts/ga4-weekly-digest.py --start 2026-11-01 --end 2026-11-07 --json
```

The `attribution_click` breakdown uses the built-in `linkDomain` dimension. Breakdowns requiring custom dimensions (`customEvent:article_slug`, `customEvent:destination`, and related parameters) degrade cleanly with a one-line notice (`custom dimension not registered yet`) until those dimensions are registered in GA4 Admin.
