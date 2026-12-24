# marcomanduca.dev — Frontend

React SPA for the personal portfolio website: public bilingual (IT/EN) pages
plus a protected admin panel backed by the FastAPI REST API (`/api/v1`).

## Stack

| Concern    | Technology                                                          |
| ---------- | ------------------------------------------------------------------- |
| Framework  | React 19 + Vite 8 + TypeScript 6                                    |
| Styling    | Tailwind CSS 4 (`@tailwindcss/vite`, CSS-first config), `cn()`      |
| State/Data | Redux Toolkit + RTK Query (single injected API slice)               |
| Routing    | React Router 8                                                      |
| Animations | Tailwind keyframes, `motion-safe:` only (reduced-motion aware)      |
| i18n       | i18next + react-i18next; language from the URL (`/it/...`)          |
| Auth       | react-oidc-context (OIDC against AWS Cognito hosted UI), admin only |
| Markdown   | react-markdown + lowlight (highlight.js) + remark-math/rehype-katex |
| SEO        | react-helmet-async                                                  |
| Lab model  | onnxruntime-web (WebGPU, WebAssembly fallback), in a worker         |
| Fonts      | @fontsource Barlow, Barlow Condensed, JetBrains Mono (self-hosted)  |
| Tests      | Vitest + React Testing Library + MSW (jsdom); Playwright (e2e)      |

No dependencies beyond the agreed list. `oidc-client-ts` is the peer
dependency required by `react-oidc-context`; both load only with the admin
routes. Code blocks are highlighted by a small rehype plugin
(`utils/rehypeHighlight.ts`) on `lowlight` + `hast-util-to-text`, registering
only the highlight.js grammars the content uses (rehype-highlight would bundle
all 37 "common" ones); `katex` is pulled in for its CSS theme. An
`overrides` entry gives `rehype-katex` and `remark-math` the same version,
since they still ask for 0.16 (GHSA-238p-pmpm-9mq7): drop it once they accept
0.18.2 or later.

## Design

"Quest Log · Trading Card": the CV presented as a collectible card game.

- **Themes.** Semantic colours (`background`, `surface`, `accent`, `warm`,
  `highlight`, …) are `--theme-*` CSS variables defined per `data-theme` in
  `src/index.css` and mapped to utilities by its `@theme inline` block
  (Tailwind 4 has no JS config; alpha modifiers such as `/50` use
  `color-mix`). Light ("Adventurers'
  Guild" parchment) is the default; dark is the "Trading Card" night teal
  palette. `public/theme-init.js` picks the theme before first paint
  (external script, as the CSP forbids inline ones): the stored choice, else
  dark only when the OS is set to dark, else light (also when storage or
  `matchMedia` are unavailable). `useTheme` toggles and persists it. `brand.*` colours are fixed across themes (card foil).
- **Fonts.** Barlow Condensed for headings/labels (`font-display`), Barlow for
  body text, JetBrains Mono for code.
- **Shared looks.** Every button, and every link that looks like one, takes its
  classes from `components/ui/buttonStyles.ts` (primary, secondary or danger;
  `sm` in the admin tables, `md`, `lg` for a project's main actions). Section
  titles, labels and panels come from `components/ui/styles.ts`; the project
  pages have a larger title of their own (`components/projects/detail/styles.ts`).
- **Footprints.** On the public pages the mouse leaves bare footprints on the
  background, left and right in turn every `STRIDE` pixels, fading after
  ~2 s (`useFootprints`, drawn by `components/layout/Footprints.tsx` behind
  the content, above the contour lines). A print lands only where the pointer
  and the whole print, toe to heel, rest on the empty background
  (`utils/isFloor.ts`: no text, control or media, and no surface with a
  background or border around it), so none slips under a card. Every print
  shown counts towards the _Level Up_ achievement. Mouse only; off under
  reduced motion. On touch screens (`(hover: none)`) and under reduced
  motion the walk is scrolling instead (`hooks/useScrollSteps.ts`): every
  60 px scrolled, up or down, is one step, jumps longer than the viewport
  (route changes, in-page links) are skipped, and the Level Up hint says
  so.
- **Home.** Flippable character card (full-art illustration on the front: a
  day scene in the light theme, a night one in the dark theme, only the
  active one requested; level badge and name box on plates themed like the
  page; the level = completed years since the first job's `start`, the same
  count as the About bio and the CV (`utils/yearsSince.ts`); skills and
  description on the back; 3D turn, instant under reduced motion; leans
  toward the mouse pointer, the foil sheen sliding after it), with the CV /
  LinkedIn / contact shortcuts under it (`components/home/HeroActions.tsx`),
  then quest log, stats, side quests and achievements. From `lg` the
  card column and the quest log stretch to the same row height, so card and
  CTAs line up with the quest log at the top and at the bottom (CTAs and
  "Full journey" pinned there). The back lists the skills (AI: Claude Code
  included) and the description, compacted on phones and in the 340px `lg`
  column so it fits. The quest log has two tabs built
  from the CV copy in the locale files (`about.experience` /
  `about.education`, each with `start`/`end` months and a `quest` block:
  guild, objective, final boss, rewards). Entries without an `end` are
  _Active Quests_ and show every detail; the rest are _Completed Quests_
  (guild and dates, newest first). Each row carries the domain symbol (work, study) and links to its
  entry on the About page timeline (`/about-me#work-2020-11`); the "next
  quest" slot links to the contacts page. The cards of a tab share one height
  (a grid of equal rows) that stays put when the language changes: minimum
  heights in `components/quests/questCardLayout.ts` come from a line budget
  with clamped text from `sm`, and from the tallest card of either language on
  phones (re-measure them when the quest copy changes).
- **Stats and side quests.** Side by side from `lg`, stacked on phones.
  _Stats_ plots the five CV skill groups on a radar (`utils/radarGeometry.ts`),
  the same groups and order as the About page skills (`SKILL_GROUPS` in
  `types/stat.ts`), with their levels (1 to 5) in `utils/statLevels.ts`. The
  scale has a stated meaning, printed under the chart (`home.stats.scale`).
  Each point shows all the group's tools on hover, focus or tap; the list
  under the chart shows each level with the main tools (`home.stats.tools`, a
  subset of the CV skills). From `lg` the stats box stretches to the height of
  the side quests beside it. _Side Quests_ deals
  the published projects as a fanned deck: the featured one first
  (`FEATURED_SLUG` in `utils/deckOrder.ts`), then oldest first, numbered
  `SQ: 01/NN` and closed by a face-down card that links to the contacts page.
  Drag the top card away, use the ←/→ buttons under the deck or press ←/→ on
  it to flip through it (`useCardDeck`, poses in `utils/deckPose.ts`); if the
  projects fail to load, an error with a retry takes its place; a project without a cover
  gets one drawn for its area.
- **Projects.** The API returns light cards for lists (`ProjectSummary`) and
  the full project for its page (`Project`), see `types/project.ts`. A project
  has one to three areas, all shown as chips on its cards and page, grouped
  in three colour families; the first sets the card's frame
  (`components/projects/areaStyles.ts`: build = frontend, backend, cloud;
  data; intelligence = ML, DL, AI). It also has a context. The Projects page,
  `projects.md` and `llms.txt` list them in the order of the Home deck
  (`utils/deckOrder.ts`); with an odd number of projects the first card takes
  the full row. Project cards show
  the cover, or the area art without one (`ProjectCover`), and are links as a whole
  (the title's link stretches over the card). From six projects
  up, the Projects page filters by area, context, technology and text
  (`utils/filterProjects.ts`); below that the filters stay hidden. The admin
  form edits the card, the page and
  the optional lab; lists of objects (metrics, topics, gallery, lab) are
  edited as JSON and validated by the API, and editing loads the full
  project first (`ProjectFormLoader`).
- **Project page.** `components/projects/detail/`: the side quest number,
  a hero (classification chips, description, the license every project
  states, the lab and the main links as buttons, the cover in its area's
  foil frame), the quest brief and key numbers, the markdown long read
  beside a side column (contents built from its `##` headings, with the
  ids the renderer gives them through the shared `remarkHeadingIds`; on phones
  they come before the text, folded; then the stack
  grouped by the technologies' registry category, topics, resources and the
  CV quest the project was born in), the gallery, the optional lab last, and
  the previous and next side quests. The lab (`components/projects/lab/`)
  compares a sample's base image with a layer through a divider dragged
  across the image; its handle is a slider for the keyboard (arrows, Home,
  End) and screen readers.
- **Diagrams.** The SVGs in `public/images/projects/` are drawn 640 units wide
  with labels of at least 14.5, so they stay readable in the text column; on
  phones a tap opens them in full (`ImageLightbox`).
- **Jumps to a section.** `ScrollToTop` brings the `#section` of the URL into
  view, and `useHoldHashTarget` keeps it there while images above it load,
  until the reader does something.
- **Lab models.** With `lab.inference` set, the lab also runs its models on the
  visitor's photo (`LabTryIt`, `hooks/useInfraredModel.ts`). A menu picks the
  model (`LabModelPicker`); a new one replaces the one in memory and starts
  from the same photo, so they can be compared (`LabModelRun`). The hero's lab
  button becomes "Try the model" and leads there. The prediction is scaled to
  its own range (`utils/irTensor.ts`), like the ready-made one. Nothing is
  downloaded until they ask, and the photo never leaves the browser.
  `workers/infrared.worker.ts` runs ONNX Runtime Web on WebGPU, or on
  WebAssembly (much slower) without it, off the main thread. The runtime is
  self-hosted, gzipped at build time (`vite/gzipAsset.ts`: CloudFront does not
  compress files over 10 MB; the plugin is registered twice in
  `vite.config.ts`, for the dev server and for the worker build), and needs
  `'wasm-unsafe-eval'` in the CSP. See
  `tools/lab-model/README.md` for the model files.
- **Card to page.** Opening a project morphs its cover from the card to the
  page with React's `<ViewTransition>` (`CoverTransition`). It needs the page
  in the same render as the click, so `ProjectLink` loads code and data on
  hover or focus, and `routes/ProjectDetailRoute.tsx` reads the code with
  `use()` (`lazy()` always shows its fallback for a moment). Browsers without
  view transitions, and reduced motion, just change page. The browser's Back
  button is not animated: the router applies it synchronously.
- **Timeline.** The About timeline fills with a CSS scroll-driven animation
  (`view-timeline`), or with a scroll listener where it is unsupported
  (`TimelineSegment`).
  Project images ship in `public/images/projects/<slug>/` and are referenced
  by path (`utils/safeUrl.ts` `safeMediaUrl`).
- **About photo.** The Home card is illustrated, so the About page shows the
  real photo beside the bio (`components/about/AboutPortrait.tsx`, foil frame
  like the card). On phones it has a full-width row of its own between the
  title and the bio, like the Home card; from `sm` it floats into the bio and
  the text wraps around it; from `lg` it is a portrait in its own column,
  beside the title and the bio. One element, placed per breakpoint (flex, float, grid areas).
- **About index and skills.** From `lg` a sticky index beside the timelines
  (`components/about/AboutIndex.tsx`) lists sections and entries and marks the
  one being read, with the same scroll-spy. The skills are the five CV groups
  plus a card for the languages, which is not on the Home radar.
- **About timeline.** Every experience and education entry is a card with
  its dot on a rail (`components/about/Timeline.tsx`). A scroll-spy
  (`useScrollSpy`) lights up the entry crossing a reading line at 35% of the
  viewport: its dot glows and its card is outlined. The rail segment from
  one dot to the next fills as that line travels between the two entries
  (`useSegmentFill`), so it reaches the next dot just as that entry lights
  up; an entry reached from a quest lands just above the line and stays lit,
  with the rail filled up to it, until the reader scrolls. Education cards
  also describe the course (department, summary, class or level, duration,
  credits, language, areas of study and a link to the official page), from
  `about.education` in the locale files, plus the study plan (`plan`, folded
  under the course count); an entry may add a certification earned along the
  way (`certificate`, linked to the issuer's public verification page).
- **Game mode.** Always on. Seven achievements unlocked by exploring (first
  visit, card flip, 3 projects, language switch, theme switch, contact
  message, 1000 footprints), shown in the Home _Achievements_ shelf with
  their hint from the start, a counter on those earned with a goal
  (`utils/achievements.ts`) and a toast on each unlock. Progress (achievements,
  projects opened, footprints shown) lives in the `game` Redux slice,
  persisted to `localStorage` only (never sent to the backend).
- **Header.** On phones the language and theme switches live in the menu
  panel, next to the navigation.
- **Learning.** Hidden until an article is published: the menu leaves it out
  and `/learning` pages answer with the 404 page (`useLearningOpen`,
  `routes/LearningGate.tsx`; drafts, which admins also get, do not count).

## Scripts

```bash
npm run dev               # Vite dev server (proxies /api to localhost:8000)
npm run build             # Type-check (tsc -b) + production build + pre-render
npm run preview           # Preview the production build
npm test                  # Run all tests once
npm run test:watch        # Watch mode
npm run test:coverage     # Coverage (v8, 80% line threshold)
npm run test:e2e          # Playwright: main journeys on the production build
npm run lint              # ESLint (flat config + typescript-eslint)
npx prettier --check .    # Formatting, as CI checks it
npm run format            # Prettier
npm run prerender         # Write dist/_routes/** + dist/sitemap.xml (after vite build)
```

Dependency install scripts are blocked by default (npm ≥ 11.20). The
`allowScripts` field in `package.json` records the reviewed ones as explicit
denials, since nothing needs them: `esbuild` (binary check; the platform
binary comes from its optional dependency), `fsevents` (prebuilt macOS
watcher), `msw` (copies a browser worker this project doesn't use) and
`protobufjs` (a version-scheme warning; comes with `onnxruntime-web`). Allow
a new one only after reviewing its script (`npm install-scripts ls`, then
`npm install-scripts approve <pkg>`).

## Environment variables

Copy `.env.example` to `.env` (never committed):

| Variable                    | Description                                       |
| --------------------------- | ------------------------------------------------- |
| `VITE_API_BASE_URL`         | Backend REST API base URL (default `/api/v1`)     |
| `VITE_COGNITO_AUTHORITY`    | Cognito user-pool OIDC issuer URL                 |
| `VITE_COGNITO_CLIENT_ID`    | Cognito app client id                             |
| `VITE_COGNITO_REDIRECT_URI` | OIDC callback (default `<origin>/admin/callback`) |
| `VITE_COGNITO_DOMAIN`       | Cognito hosted UI origin (sign-out redirect)      |

## Structure

```
src/
├── components/
│   ├── ui/          # Atomic primitives: Button, Card, Badge, Tag, Input, ...
│   ├── layout/      # Header, NavBar, Footer, SocialLinks, LanguageSwitcher, layouts
│   ├── markdown/    # MarkdownRenderer (lazy: highlight subset + KaTeX), zoomable MarkdownImage
│   ├── seo/         # Seo (helmet meta + OpenGraph + canonical)
│   ├── home/        # CharacterCard, HeroActions, stats radar, side-quests deck
│   ├── projects/    # ProjectCard, ProjectCover, ProjectFilters, AreaChip, AreaArt, detail/, lab/
│   ├── learning/    # ArticleCard
│   └── contact/     # ContactForm (with honeypot anti-spam), ContactChannels
├── pages/           # Route-level components (+ pages/admin/ for the panel)
├── hooks/           # useAuth (admin-group check), useLanguage, useMediaUpload
├── services/        # RTK Query base api + domain endpoints, OIDC UserManager/session
├── store/           # Redux store factory
├── i18n/            # i18next init + locales/{en,it}.json
├── data/            # profile.json: name, role, profile links (also read by the pre-render)
├── types/           # Interfaces mirroring backend schemas + enums
├── utils/           # cn, formatDate, env, getAccessToken, markdown helpers
├── routes/          # Route table, lazy AdminRoutes (auth context) + ProtectedRoute
└── test/            # Vitest setup, MSW server/handlers, render helpers
```

## i18n

- Languages: English and Italian, each with its own URLs: English at the
  unprefixed paths (`/projects`, also the `x-default`), Italian under `/it`
  (`/it/projects`). The public routes are mounted once per language
  (`routes/index.tsx`) under `routes/LanguageScope.tsx`, which sets the UI
  language from the URL and renders the first page only once it matches.
- Internal links go through `LocaleLink` / `LocaleNavLink`
  (`components/ui/`), which keep the current language
  (`hooks/useLocalePath.ts`, `utils/localePath.ts`). The language switch
  moves to the same page in the other language, keeping query, hash and
  scroll position.
- A visitor who lands on an English URL but prefers Italian (the last
  language shown on this device in `localStorage`, else the browser's) is
  sent to the Italian page once, on arrival; in-site navigation and Italian
  URLs never redirect. Outside the public pages (`/admin`) the language
  comes from `localStorage`, then the browser, fallback **EN**.
- All UI strings live in `src/i18n/locales/{en,it}.json`.
- Backend content fields are bilingual objects (`{ it, en }`); the
  `useLanguage().localize()` helper picks the current language with an
  English fallback.

## Auth

`/admin` routes are wrapped by `ProtectedRoute`:

1. Unauthenticated users are redirected to the Cognito hosted UI, always in
   English (`lang` parameter, `src/services/userManager.ts`) and with the light
   theme (`infra/terraform/modules/auth/branding.tf`).
2. Authenticated users must belong to the **Administrators** Cognito group
   (`cognito:groups` claim); otherwise a forbidden message is shown.
3. The Cognito access token is attached as a `Bearer` header by the RTK
   Query base layer.
4. An expired stored token is renewed (silent refresh-token grant) before
   the request goes out. When the API rejects a token (401), the base layer
   renews it and retries. Requests rejected at the same time share one
   refresh. If Cognito refuses the refresh (or there is no refresh token),
   the session is ended through the shared `UserManager`
   (`services/userManager.ts`) and the request is retried anonymously, so
   public pages keep working; a network failure keeps the session instead.
5. A session that ends while an admin page is open never redirects away:
   `ProtectedRoute` keeps the page (and any unsaved form) under a
   "sign in again" banner, and leaving a form with unsaved changes asks for
   confirmation (`useUnsavedChangesGuard`).
6. The auth context (`AuthProvider`) lives in the lazy `routes/AdminRoutes.tsx`
   chunk, so the OIDC libraries never ship in the public bundle. The
   `?code=&state=` exchange runs only on the redirect URI's path
   (`/admin/callback`), never on public pages.

## Testing

- Tests are co-located with their source files (`Component.test.tsx`).
- API calls are mocked at the network level with **MSW** (never by patching
  `fetch`); handlers live in `src/test/mocks/handlers.ts`.
- Behavior-first queries (`getByRole`, `getByLabelText`) and `userEvent`.
- Coverage: v8 provider, 80% line threshold (`npm run test:coverage`).
- **End to end** (`e2e/`, Playwright): every public page in both languages
  (no console errors, no horizontal overflow), menu, language and theme
  switches, the contact form, the 404 page, and the admin sign-in redirect
  and panel, on a desktop and a phone viewport. They run the production build
  (`vite build --mode e2e`, so `.env.production` is never read) with the API
  and Cognito mocked in the browser (`e2e/support/`). Once per machine:
  `npx playwright install chromium`, or use the installed Chrome with
  `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`. `@playwright/test` is the only
  dependency it needs: jsdom has no layout, navigation or real redirects.

## Docker

Multi-stage image: `node:24-slim` build → `nginxinc/nginx-unprivileged:1.30-alpine`
serve (non-root, listens on **8080**), both pinned by digest. nginx stays on the
stable branch (even minors): Dependabot only proposes its patch releases, and
the yearly move to the next stable is done by hand. nginx mirrors the CloudFront
routing (a route's pre-rendered page from `dist/_routes/`, else the SPA shell;
a missing file or a path that is no route of the app is a real 404) and proxies `/api/` to the backend; the upstream is templated via
the `BACKEND_UPSTREAM` env var (default `http://backend:8000`), so it works out
of the box with compose. Security headers (CSP, Permissions-Policy,
Referrer-Policy, …) live in `nginx/security-headers.conf`, mirroring the
CloudFront policy.

Vite inlines `VITE_*` variables at build time, so they are build args
(`VITE_API_BASE_URL`, `VITE_COGNITO_AUTHORITY`, `VITE_COGNITO_CLIENT_ID`,
`VITE_COGNITO_REDIRECT_URI`, `VITE_COGNITO_DOMAIN`):

```bash
docker build -t marcomanduca-frontend \
  --build-arg VITE_COGNITO_CLIENT_ID=your-client-id .
docker run -p 8080:8080 -e BACKEND_UPSTREAM=http://backend:8000 marcomanduca-frontend
```

## SEO

- Link previews (LinkedIn, Slack, X, …) and crawlers that do not run JS only
  see the served HTML, so `npm run build` pre-renders every public route:
  `scripts/prerender/` copies the built `index.html` to
  `dist/_routes/<path>.html` with that route's title, description, canonical,
  hreflang alternates, OpenGraph and Twitter tags, replacing the block
  between the `<!-- seo:start -->` / `<!-- seo:end -->` markers. Every page
  is written in both languages (`_routes/projects.html`,
  `_routes/it/projects.html`), with `<html lang>` and `og:locale` set to the
  page's language and the texts from that language (bilingual API fields
  fall back to English). On AWS
  the CloudFront function serves those pages for the paths the deploy lists
  in its key value store, and the generic shell otherwise (content published
  after the last deploy still works, with generic meta). The tags carry
  `data-rh`, so `Seo` replaces rather than duplicates them at runtime; keep
  `scripts/prerender/html.mjs` in sync with `components/seo/Seo.tsx`.
- The same pages carry the **text** of the route
  (`scripts/prerender/content.mjs` and its templates in `content/`): the CV,
  the projects with their long read, the privacy policy, as plain semantic
  HTML inside `#root`, from the same locale files and API content as the app.
  Crawlers and AI assistants that do not run JS would otherwise find an empty
  body. With JS it is never seen: `theme-init.js` adds the `js` class before
  the first paint, `index.css` hides the block, and React replaces it. When a
  page gains content worth finding, add it to its template too.
- Every page also has a **Markdown version** at its path plus `.md`
  (`/about-me.md`, `/it/projects/<slug>.md`; `/index.md` for the home page),
  written from the same templates by `scripts/prerender/markdown.mjs`, and
  `/llms.txt` indexes them for AI assistants. The backend's MCP server serves
  `/about-me.md` as the CV.
- `dist/_routes/404.html` is the not-found page, `noindex`. CloudFront serves
  it with a 404 status for any path that is no route of the app (see
  `infra/README.md`); an unknown project or article slug still gets the shell,
  since it may have been published after the last deploy. A new public route
  must be added to `site_viewer_request.js` and `nginx/default.conf.template`.
- `Seo` component sets title, description, canonical, the page in both
  languages (`hreflang` `en`, `it` and `x-default` = English), OpenGraph
  (`en_GB`/`it_IT` locales) and optional `noindex` per page; 404 pages are
  `noindex` and list no alternates. Detail pages use slug-based URLs. Titles read
  `<page> — Marco Manduca`, the home page `Marco Manduca — AI & Data Professional`
  (name, role and profile links live in `src/data/profile.json`, read by
  both `Seo` and the pre-render step).
- The pre-rendered home pages (`/` and `/it`) also carry a schema.org
  `Person` (JSON-LD:
  name, role, GitHub/LinkedIn `sameAs`, alma mater). It has no `data-rh`, so
  `Seo` leaves it alone; non-JS `<script>` data blocks are not subject to the
  CSP `script-src`.
- `public/robots.txt` allows everything except `/admin` and the internal
  `/_routes/` and `/_deploys/` prefixes. AI training crawlers (GPTBot,
  ClaudeBot, Google-Extended, CCBot, …) are blocked; AI search and
  on-demand fetchers (OAI-SearchBot, ChatGPT-User, Claude-User,
  PerplexityBot, …) are allowed, so the site can surface in AI search.
- The same pre-render step writes `dist/sitemap.xml`: the static routes plus
  the published project and learning pages (with `<lastmod>`), `/learning`
  itself only once an article is published, each in both languages with its
  `xhtml:link` hreflang alternates. It reads the live API and skips
  the dynamic pages when it can't (`PRERENDER_STRICT=1`, set by the deploy
  script, makes that an error).
