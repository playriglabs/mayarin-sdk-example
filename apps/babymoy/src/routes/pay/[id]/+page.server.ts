import { redirect } from "@sveltejs/kit";
import { toPublicOrder } from "@repo/core";
import { O, pipe } from "@repo/core/fp";
import { getProduct } from "@/lib/catalog";
import { kit } from "@/lib/server/commerce";

/** Product lines carry `slug:size` as sku: show the shop's own photo; delivery lines have none. */
const localImage = (sku: string) =>
  pipe(
    getProduct(sku.split(":")[0] ?? ""),
    O.map((p) => p.images[0] ?? ""),
    O.toUndefined,
  );

export const load = async ({ params }) => {
  const order = await kit.store.get(params.id);
  if (!order) redirect(303, "/track?notfound=1");
  if (order.checkoutUrl) redirect(303, `/order/${order.id}`); // hosted checkout order
  const { id, lines, total, currency } = toPublicOrder(order);
  return {
    order: { id, total, currency, lines: lines.map((l) => ({ ...l, image: l.sku.includes(":") ? localImage(l.sku) : undefined })) },
  };
};
