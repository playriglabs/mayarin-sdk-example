---
name: functional-ts
description: Functional TypeScript conventions for this monorepo (ts-belt + ts-pattern). Use whenever writing or changing TypeScript/TSX in apps/* or packages/* — validation, route handlers, data transforms, status mapping, error handling, React components.
---

# Functional TypeScript in this repo

Two libraries, one import path:

```ts
import { A, D, O, R, S, N, pipe, flow, match, P, tryAsync, sequence, ensure, type Option, type Result } from "@repo/core/fp";
```

Never import `@mobily/ts-belt` or `ts-pattern` directly. `@repo/core/fp` is the single dialect, and it adds the helpers below.

## Rules

1. **Data in, data out.** Keep pure functions (pricing, validation, mapping) apart from effects (store, Mayarin SDK, `fetch`). Effects live at the edges: route handlers in `packages/mayarin/src/kit.ts`, stores in `packages/core/src/store`.
2. **No throwing for expected failures.** Validation and "not found" are values:
   - may be missing → `Option<T>` (`T | undefined` in ts-belt): `O.fromNullable`, `O.map`, `O.flatMap`, `O.match`, `O.getWithDefault`.
   - may fail with a reason → `Result<T, string>`: `R.Ok`, `R.Error`, `R.map`, `R.flatMap`, `R.match`, `R.fromNullable(errorMessage)`.
   - an effect that can throw (SDK call, I/O) → wrap with `tryAsync(() => ...)` to get `Result<T, unknown>`, then `R.match`.
   Throwing is fine only for real bugs and for the client-side `request()` helper whose callers catch.
3. **Branch with `match`, not `switch`/`if` chains**, whenever there are 3+ cases or a union/status: end with `.exhaustive()` so a new status is a compile error. `.otherwise()` only for open sets (numbers, strings from outside).
4. **Transform collections with `pipe` + `A`/`D`**, not loops with mutation: `pipe(list, A.filter(...), A.map(...), A.groupBy(...))`. A plain `for` loop is acceptable inside a small helper when it is clearer (see `sequence`).
5. **Immutability.** No `push`, `Object.assign`, or mutation of arguments. Return new objects (`{ ...order, ...patch }`, `D.set`, `A.append`).
6. **ts-belt Results hold non-nullable values.** `R.Ok(undefined)` does not type-check. For `void` effects return a marker: `tryAsync(() => sdk.call().then(() => true))`. Read a narrowed Result with `R.isError(r) ? r._0 : ...`.
7. **Validators are curried and composable** (`packages/core/src/validate.ts`): `v.matches(rule, msg)(value)`, `v.oneOf(options, msg)`, `v.between(min, max, msg)`, read request fields with `v.str(body, key)` / `v.int(body, key)`. Combine a record of field Results with `sequence({...})` (first error wins).
8. **Server prices everything.** A `buildDraft(body): Result<OrderDraft, string>` reads only ids/quantities/buyer text from the body and takes prices from the server catalog.

## Patterns from the codebase

Validation pipeline (simplified from apps/gaming/src/lib/draft.ts):

```ts
export const buildDraft = (body: unknown): Result<OrderDraft, string> =>
  pipe(
    O.flatMap(getGame(v.str(body, "gameSlug")), (game) =>
      O.map(getProduct(game, v.str(body, "productId")), (product) => ({ game, product })),
    ),
    R.fromNullable("Game atau produk tidak valid"),
    R.flatMap(({ game, product }) => R.map(account(game, body), (fields) => toDraft(game, product, fields))),
  );
```

Exhaustive status mapping (packages/mayarin/src/gateway.ts):

```ts
const toOrderStatus = (status: IntentStatus): OrderStatus | undefined =>
  match(status)
    .with("COMPLETED", () => "PAID" as const)
    .with("FAILED", () => "FAILED" as const)
    .with("EXPIRED", () => "EXPIRED" as const)
    .with("CREATED", "CONFIRMED", "PROCESSING", () => undefined)
    .exhaustive();
```

Effect at the edge (packages/mayarin/src/kit.ts):

```ts
const hosted = await tryAsync(() => gateway.hostedCheckout(order));
return R.match(
  hosted,
  async ({ url }) => json({ orderId: order.id, url }),
  async (err) => {
    console.error("checkout failed", describeError(err));
    return fail("Gagal membuat pembayaran, coba lagi", 502);
  },
);
```

Rendering by state in React (shape of packages/ui/src/HeadlessPay.tsx):

```tsx
{match(state)
  .with({ status: "SELECT" }, ({ rails }) => <RailPicker rails={rails} />)
  .with({ status: P.union("CREATED", "CONFIRMED", "PROCESSING"), deposit: P.nonNullable }, ({ deposit }) => <Deposit d={deposit} />)
  .with({ status: "COMPLETED" }, () => <Paid />)
  .with({ status: P.union("FAILED", "EXPIRED") }, ({ status }) => <Retry status={status} />)
  .exhaustive()}
```

In Svelte 5, the same `match` drives `{#if}` blocks less well; compute the branch in the script with `match(...).exhaustive()` (see `apps/babymoy/src/lib/components/OrderStatus.svelte`) and keep `$derived` values pure (`pipe` + `A` in `cart.svelte.ts`).

## Checklist before finishing a change

- [ ] Expected failures are `Option` / `Result`, not exceptions or `null` checks scattered around.
- [ ] Every union / status branch uses `match(...).exhaustive()`.
- [ ] No mutation of inputs; collections go through `pipe` + `A` / `D`.
- [ ] Imports come from `@repo/core/fp`.
- [ ] `pnpm typecheck` (moon `:typecheck`) passes.
