# dayzento.com

The DayZento website. The locked design is website v8 (decisions in the app repo: `docs/review/decisions.md`, "Website v8 locked"; build plan: `docs/review/2026-12-12_p2s9_4.md`).

## Folders

| Folder | What |
|---|---|
| `src/` | The sources. Edit these. `index.html` is the one page; `css/` and `js/` its files; `fonts/` self-hosted fonts; `img/` icons and the share image (Play feature graphic G7) |
| `tools/build.mjs` | Builds `src/` into `docs/` |
| `tools/import-v8.mjs` | Record only: how `src/index.html` was made once from the v8 mockup. It refuses to run again |
| `docs/` | The built site. Never edit it; run the build |
| `index.html`, `assets/` | The "Coming soon" page, served from `main` until the go |

## Build

```
node tools/build.mjs --state soon    before the closed test: "Coming soon", nothing to tap
node tools/build.mjs --state test    closed test: "Join the test" (default)
node tools/build.mjs --state live    on Google Play: "Get the app"
```

Add `--deploy` before a push to `main`: it refuses while a placeholder is left. The Home widget is hidden until app version 1.0.1; then set `WIDGET = true` in `tools/build.mjs`.

The build removes the other launch states from the page and fails on a missing file, a script that needs a removed element, "ad-free" without "in v1.0", or Bank SMS named.

## Going live

Work is on branch `site-build`. Nothing goes live until Ronak says go: then `site-build` is merged into `main` and GitHub Pages is switched to `main`, folder `/docs`.
