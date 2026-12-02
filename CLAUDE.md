# mayarin-commerce

Monorepo for Mayarin SDK example storefronts. moon (v2) + pnpm workspaces, Node 24.

- `apps/gaming` — GamingFun game top up (Astro 7 SSR + React islands, Tailwind v4). Deployed to Netlify (`netlify.toml`).
- `apps/babymoy` — BABYMOY baby/kids clothing marketplace (SvelteKit 3, Svelte 5 runes, Tailwind v4, `@lucide/svelte`, Google Sans), SGD, English copy and file names. Imports inside an app use `@/...` (= `src/...`).
- `packages/core` — order domain, money format, validators, order store (JSON file locally, Netlify Blobs on Netlify), `@repo/core/fp`.
- `packages/mayarin` — Mayarin SDK gateway + `createCommerceKit` (API route handlers).
- `packages/ui` — shared React components (HeadlessPay, OrderStatus, ...), `Shell.astro`, `theme.css`.
- `packages/astro-preset` — `defineCommerceApp` (adapter switch node/netlify, env schema) and the `commerceRoutes` integration that injects `/api/checkout`, `/api/pay/[id]`, `/api/orders/[id]`, `/api/webhooks/mayarin`, `/order/[id]`, `/pay/[id]`, `/cek-transaksi`, mock pay.

Rules:
- Use pnpm and moon only (no npm). Run tasks with `pnpm moon run <project>:<task>`; versions live in the `catalog:` of `pnpm-workspace.yaml`.
- Write TypeScript in the functional style of the `functional-ts` skill (`.claude/skills/functional-ts`): ts-belt + ts-pattern via `@repo/core/fp`.
- Each app has its own `.env` with app-prefixed variables (`GAMING_MAYARIN_SECRET_KEY`, ...). Never share or inline secrets; they are read at runtime through `astro:env/server`.
- UI copy: Indonesian in gaming, English in babymoy.
- Don't do visual checks in a browser; verify with typecheck, build and HTTP smoke tests. The user does visual QA.
