# Alpha EVP Platform — Demo

A presentation-ready functional demo of the Alpha enterprise retention (EVP)
platform: three role experiences (L1 fund manager, L2 company administrator,
L3 employee) built on a typed mock data adapter.

**There is no backend by design.** All data comes from in-memory seeds plus
`localStorage`, so the whole application runs as static files.

## Running locally

```bash
npm install
npm run dev
```

Then open the printed URL. `npm run build` type-checks and produces `dist/`;
`npm run preview` serves that build.

## Deployment

Pushed to `main`, the workflow in `.github/workflows/deploy.yml` type-checks,
builds and publishes to GitHub Pages.

Two settings make it work on a static host and are worth knowing before
changing anything:

- **`base: './'`** in `vite.config.ts` — relative asset URLs, so the build runs
  from any sub-path without being told the repository name.
- **`HashRouter`** in `src/App.tsx` — GitHub Pages has no rewrite rules, so a
  request for `/l3/plan` would 404. Routing through the hash keeps deep links
  and refreshes working. URLs look like `…/#/l3/plan`.

First-time setup: **Settings → Pages → Source → GitHub Actions**. Without it
the workflow succeeds and nothing appears at the site URL.

## Demo controls

- **Role switcher** (top bar, tagged 展示模式) — switch between L1 / L2 / L3.
- **Demo-state controller** (bottom of overview pages) — replay any reaction
  state; scenarios using synthetic figures are labelled on screen.
- **功能導覽** (Help drawer or user menu) — replayable guided tour per role.
- **Alpha 助理** (bottom-right) — page-aware assistant grounded in the current
  page's data.
- **重設示範資料** (user menu) — clears everything the demo has written and
  returns to the seeded state.

## Documentation

`docs/ALPHA_PLATFORM_DESIGN_SYSTEM.md` is the active visual and interaction
authority. Other files under `docs/` are project history; where they disagree
with it about anything shared, it wins.
