import { redirect } from "@sveltejs/kit";
import { kit } from "@/lib/server/commerce";

export const load = async ({ params }) => {
  if (!kit.isMock) redirect(303, "/");
  const order = await kit.store.get(params.id);
  if (!order) redirect(303, "/");
  return { id: order.id, title: order.title, total: order.total, currency: order.currency };
};
