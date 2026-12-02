import { CATEGORY_LABEL, categories, getProducts, getStores, type Category } from "@/lib/catalog";

export const load = ({ url }) => {
  const category = url.searchParams.get("category") as Category | null;
  const store = url.searchParams.get("store");
  const products = getProducts().filter((p) => (!category || p.category === category) && (!store || p.store === store));
  return {
    products,
    category,
    store,
    filters: categories().map((c) => ({ id: c, label: CATEGORY_LABEL[c] })),
    stores: getStores(),
  };
};
