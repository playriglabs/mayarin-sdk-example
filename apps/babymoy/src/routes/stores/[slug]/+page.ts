import { error, redirect } from "@sveltejs/kit";
import { getStore } from "@/lib/catalog";

export const load = ({ params }) => {
  if (!getStore(params.slug)) error(404, "Store not found");
  redirect(307, `/shop?store=${params.slug}`);
};
