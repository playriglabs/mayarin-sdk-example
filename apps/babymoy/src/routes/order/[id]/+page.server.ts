import { redirect } from "@sveltejs/kit";
import { toPublicOrder } from "@repo/core";
import { kit } from "@/lib/server/commerce";

export const load = async ({ params }) => {
  const order = await kit.getOrder(params.id);
  if (!order) redirect(303, "/track?notfound=1");
  return { order: toPublicOrder(order) };
};
