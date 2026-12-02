import { v, type OrderDraft, type OrderLine } from "@repo/core";
import { A, O, R, pipe, sequence, type Result } from "@repo/core/fp";
import { DELIVERY_PER_STORE, getProduct, getStore, MAX_QTY, skuOf, type Product } from "@/lib/catalog";

type Picked = { product: Product; size: string; qty: number };

const item = (raw: unknown): Result<Picked, string> =>
  pipe(
    getProduct(v.str(raw, "slug")),
    R.fromNullable("A product in your bag is no longer available"),
    R.flatMap((product) => {
      const size = pipe(product.sizes, A.find((s) => s.label === v.str(raw, "size")));
      if (!size) return R.Error(`Choose a size for ${product.name}`);
      if (!size.inStock) return R.Error(`${product.name} in ${size.label} just sold out`);
      return R.map(v.between(1, MAX_QTY, `Quantity of ${product.name} must be 1 to ${MAX_QTY}`)(v.int(raw, "qty")), (qty) => ({
        product,
        size: size.label,
        qty,
      }));
    }),
  );

const items = (body: unknown): Result<Picked[], string> => {
  const raw = (body as { items?: unknown } | undefined)?.items;
  if (!Array.isArray(raw) || raw.length === 0) return R.Error("Your bag is empty");
  if (raw.length > 30) return R.Error("Too many items in one order");
  return A.reduce(raw, R.Ok<Picked[]>([]) as Result<Picked[], string>, (acc, next) =>
    R.flatMap(acc, (list) => R.map(item(next), (picked) => [...list, picked])),
  );
};

const delivery = (body: unknown) =>
  sequence({
    name: v.matches(/^.{2,60}$/, "Enter the recipient's name")(v.str(body, "name")),
    email: v.matches(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Enter a valid email")(v.str(body, "email")),
    phone: v.matches(/^(\+65)?[689]\d{7}$/, "Enter a Singapore number, e.g. 9123 4567")(v.str(body, "phone").replace(/\s/g, "")),
    address: v.matches(/^.{6,160}$/, "Enter the delivery address")(v.str(body, "address")),
    postal: v.matches(/^\d{6}$/, "Postal code has 6 digits")(v.str(body, "postal")),
  });

/** Product lines plus one delivery line per store (each store ships separately). */
const toLines = (picked: Picked[]): OrderLine[] => [
  ...A.map(picked, ({ product, size, qty }) => ({
    sku: skuOf(product.slug, size),
    name: `${product.name} (${size})`,
    unitPrice: product.price,
    quantity: qty,
    image: product.checkoutImage ?? product.images[0],
  })),
  ...pipe(
    picked,
    A.map((p) => p.product.store),
    A.uniq,
    A.map((store) => ({
      sku: `delivery:${store}`,
      name: `Delivery from ${pipe(getStore(store), O.mapWithDefault(store, (s) => s.name))}`,
      unitPrice: DELIVERY_PER_STORE,
      quantity: 1,
    })),
  ),
];

/** Validate a checkout and price it from the server catalog. */
export const buildDraft = (body: unknown): Result<OrderDraft, string> =>
  R.flatMap(items(body), (picked) =>
    R.map(delivery(body), (to) => {
      const count = A.reduce(picked, 0, (n, p) => n + p.qty);
      const first = picked[0]!.product.name;
      return {
        title: count === 1 ? first : `${first} + ${count - 1} more`,
        lines: toLines(picked),
        customer: { ...to, stores: pipe(picked, A.map((p) => p.product.store), A.uniq, A.join(",")) },
        retryHref: "/checkout",
      };
    }),
  );
