# mayarin-commerce

Example storefronts paid with crypto via [Mayarin](https://docs.mayarin.xyz/), as a moon + pnpm monorepo.

| Project | What |
|---|---|
| `apps/gaming` | **GamingFun**: game top ups (Mobile Legends, Genshin Impact, Free Fire, Roblox, Ragnarok M, CODM). Astro. Deployed to Netlify. |
| `apps/babymoy` | **BABYMOY**: baby and kids clothing marketplace (3 stores, bag, multi-store delivery), priced in SGD. SvelteKit 3 + Svelte 5, Lucide icons, Google Sans. |
| `packages/core` | Order domain, validators, `rupiah`, order store (JSON file / Netlify Blobs), `@repo/core/fp` (ts-belt + ts-pattern). |
| `packages/mayarin` | Mayarin SDK gateway and `createCommerceKit`: checkout, headless pay, order status, webhook handlers (plain `Request -> Response`, used by Astro and SvelteKit). `@repo/mayarin/client`: browser `startCheckout` / `request`. |
| `packages/ui` | Shared React components and `Shell.astro` layout for Astro apps, theme tokens. |
| `packages/astro-preset` | `defineCommerceApp()` (Node or Netlify adapter, typed env) and the integration that injects the shared checkout routes. |

Stack: Astro 7 + React 19 (gaming), SvelteKit 3 + Svelte 5 (babymoy), Tailwind v4, TypeScript, `@mayarin/sdk` 0.1.0-next.6, ts-belt, ts-pattern. Node 24, pnpm 10, moon 2.

## Setup

```bash
corepack enable                 # pnpm from "packageManager"
pnpm install
cp apps/gaming/.env.example apps/gaming/.env   # fill GAMING_MAYARIN_SECRET_KEY, GAMING_MAYARIN_MERCHANT_ID, ...
pnpm moon run gaming:dev        # http://localhost:4321
```

Without `GAMING_MAYARIN_SECRET_KEY` the app runs in demo mode with a simulated payment page.

## Tasks (moon)

| Command | |
|---|---|
| `pnpm moon run gaming:dev` | GamingFun dev server, http://localhost:4321 |
| `pnpm moon run babymoy:dev` | BABYMOY dev server, http://localhost:4322 |
| `pnpm moon run gaming:build` | production build (Node standalone locally, Netlify Function on Netlify) |
| `pnpm moon run gaming:preview` | build + serve |
| `pnpm moon run :typecheck` | `astro check` / `tsc` for every project |
| `pnpm moon run gaming:gen-data` | regenerate `src/data/games.json` |

Dependency versions are pinned once in the `catalog:` of `pnpm-workspace.yaml`.

## Environment

Every app has its own `.env` in its folder, with its own prefix (`GAMING_`, `BABYMOY_`), so apps never share keys or merchants. Variables are read at runtime, never inlined into the bundle: Astro through `astro:env/server` (declared by `defineCommerceApp({ envPrefix })`), SvelteKit through `$app/env/private` (declared in `apps/babymoy/src/env.ts`). BABYMOY uses the same names with the `BABYMOY_` prefix; see `apps/babymoy/.env.example`.

| Variable | |
|---|---|
| `GAMING_MAYARIN_SECRET_KEY` | secret key; empty = demo mode |
| `GAMING_MAYARIN_API_URL` | `https://api.mayarin.xyz` or the testnet API |
| `GAMING_MAYARIN_WEBHOOK_SECRET` | webhook signing secret |
| `GAMING_MAYARIN_MERCHANT_ID` / `_NAME` / `_CITY` / `_COUNTRY` | merchant on the intent |
| `GAMING_SITE_URL` | public origin (product images on hosted checkout); on Netlify falls back to `URL` |
| `GAMING_ORDER_STORE` | `auto` (default: Netlify Blobs on Netlify, `.data/*.json` locally), `file`, `blobs` |

## Deploy to Netlify

One Netlify site per app, each with its own `netlify.toml` in the app folder (`apps/gaming/netlify.toml`, `apps/babymoy/netlify.toml`), running `pnpm --dir ../.. moon run <app>:build`. Netlify sets `NETLIFY=true`, so each app switches to its Netlify adapter (`@astrojs/netlify`, `@sveltejs/adapter-netlify`); orders go to Netlify Blobs, no database needed.

1. New site from this repo with **Base directory** `apps/gaming` or `apps/babymoy`; Netlify picks up that folder's `netlify.toml`.
2. Add that app's variables (`GAMING_*` or `BABYMOY_*`) in Site settings → Environment variables.
3. Point the Mayarin webhook at `https://<site>/api/webhooks/mayarin`.

## How payment works

1. `POST /api/checkout` (`{ mode: "headless" | "hosted", ...fields }`) validates the body, prices it from the server catalog and stores the order. Hosted mode also creates a Mayarin cart checkout (`commerce.carts.checkout`) and returns its URL for the modal (`openCheckout` from `@mayarin/sdk/embed`) or a new tab.
2. Headless: `/pay/:id` lists rails from `commerce.rails()` (with chain/asset icons). Picking one creates + confirms a deposit-match intent; the page shows QR, amount, address. `DELETE /api/pay/:id` cancels to switch rail; on testnet `PUT /api/pay/:id` simulates the deposit.
3. Status is settled server-side: `POST /api/webhooks/mayarin` (signature verified, intent re-read), with `GET /api/orders/:id` re-reading the intent as a fallback.

## BABYMOY

- Seed data: `apps/babymoy/src/lib/catalog.ts` (3 stores, 13 products, sizes with stock, size guides, SGD prices). Photos in `static/products`, from Unsplash (credits in `apps/babymoy/CREDITS.md`).
- Bag lives in localStorage (`src/lib/cart.svelte.ts`); the server re-prices every order (`src/lib/server/draft.ts`) and adds S$4.50 delivery per store.
- Without `BABYMOY_MAYARIN_SECRET_KEY` it runs in demo mode: Mayarin checkout goes to a simulated payment page, stablecoin transfer is disabled.
- SvelteKit 3 notes: config lives in `sveltekit({...})` in `vite.config.ts`; `$lib` is gone; both apps import their own code as `@/...` (`src/...`), via `paths` in `tsconfig.json` plus a Vite alias in babymoy.
- Deploy: same adapter switch as gaming (`NETLIFY=true` → `@sveltejs/adapter-netlify`).

## Adding an app

Create `apps/<name>` with `astro.config.ts` (`defineCommerceApp({ port, envPrefix: "<NAME>" })`), `src/commerce.ts` exporting `kit = createCommerceKit({ ..., buildDraft })`, `src/layouts/Layout.astro`, its own `.env` and a `moon.yml` tagged `astro`. Checkout, payment, order and webhook routes come from the preset.
