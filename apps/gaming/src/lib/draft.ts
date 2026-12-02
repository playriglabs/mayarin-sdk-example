import type { OrderDraft } from "@repo/core";
import { match, O, pipe, R, sequence, type Result } from "@repo/core/fp";
import { v } from "@repo/core";
import { getGame, getProduct } from "@/lib/catalog";
import type { Game, GameField } from "@/lib/types";

/** Rule for one account field, from the catalog's field definition. */
const fieldRule = (field: GameField) =>
  match(field)
    .with({ type: "select" }, (f) => v.oneOf(f.options ?? [], `${f.label} tidak valid`))
    .with({ format: "username" }, (f) => v.matches(/^[A-Za-z0-9_]{3,20}$/, `${f.label} tidak valid`))
    .with({ key: "zoneId" }, (f) => v.matches(/^\d{1,8}$/, `${f.label} tidak valid`))
    .otherwise((f) => v.matches(/^\d{4,20}$/, `${f.label} tidak valid`));

const account = (game: Game, body: unknown): Result<Record<string, string>, string> =>
  sequence(Object.fromEntries(game.fields.map((f) => [f.key, fieldRule(f)(v.str(body, f.key))])));

/** Validate a top up request and price it from the server catalog. */
export const buildDraft = (body: unknown): Result<OrderDraft, string> =>
  pipe(
    O.flatMap(getGame(v.str(body, "gameSlug")), (game) =>
      O.map(getProduct(game, v.str(body, "productId")), (product) => ({ game, product })),
    ),
    R.fromNullable("Game atau produk tidak valid"),
    R.flatMap(({ game, product }) =>
      R.map(account(game, body), (fields) => ({
        title: `${game.name} · ${product.name}`,
        lines: [{ sku: product.id, name: product.name, unitPrice: product.price, quantity: 1, image: game.checkoutImage }],
        customer: { game: game.name, ...fields },
        retryHref: `/${game.slug}`,
      })),
    ),
  );
