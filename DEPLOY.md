# Deploy notes

This repo builds four different things from the same source. Only two of them ever go on
Netlify — the other two are the Etsy buyer deliverables and never get a public URL.

| Build | Command | Output | Where it lives |
|---|---|---|---|
| Buyer file (blank) | `npm run build` | `dist/index.html` | Delivered as the Etsy digital download. Never hosted. |
| Buyer file (demo, for screenshots) | `npm run build:demo` | `dist-demo/index.html` | Local only — open it or `npm run dev:demo` to take listing screenshots. Fully editable, not read-only. |
| Installable web app | `npm run build:web` | `dist-web/` | Netlify site #1 — the live PWA, `netlify.toml` at repo root. |
| Try-before-you-buy demo | `npm run build:demo-web` | `dist-demo-web/` | Netlify site #2, see below. |

## Netlify site #2: the read-only demo (`demo-web`)

This is the "view the demo" link on the Etsy listing. It's a **second Netlify site pointed at
this same repo**, not a branch and not a fork — same working agreement as the rest of the
project (one codebase, different build modes).

Netlify site settings for this second site:
- **Build command:** `npm run build:demo-web`
- **Publish directory:** `dist-demo-web`
- Base directory: repo root (same as site #1).

There's no `netlify.toml.demo` file read automatically by Netlify — `netlify.toml` at the repo
root is already claimed by site #1 (the PWA build). Set the build command and publish directory
for site #2 directly in that site's Netlify dashboard (Site configuration → Build & deploy).
The `dist-demo-web` output already carries its own `_headers` file (copied from
`demo-web-assets/_headers` during the build) with `X-Robots-Tag: noindex` plus basic
security headers, and its `index.html` is retitled "Locked In Demo" with a `noindex` meta tag —
both are added automatically by the `demo-web` Vite mode, no manual step needed.

Before going live, open `src/demo.ts` and fill in `DEMO_BUY_URL` with the real Etsy listing link
— every "Get the full app" button and the read-only toast link to that constant.

## Checks before (re-)deploying the demo

```
npm run build:demo-web
npm run test:demo-readonly   # Playwright: confirms nothing in the seed data can change
npm run shots:demo-web       # optional: screenshots into scripts/shots/
```
