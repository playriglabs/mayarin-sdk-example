import { error } from "@sveltejs/kit";
import { CATEGORY_LABEL, getProduct, getStore, productsOf, SIZE_GUIDES } from "@/lib/catalog";

export const load = ({ params }) => {
  const product = getProduct(params.slug);
  if (!product) error(404, "Product not found");
  return {
    product,
    store: getStore(product.store)!,
    category: { id: product.category, label: CATEGORY_LABEL[product.category] },
    guide: SIZE_GUIDES[product.chart],
    more: productsOf(product.store).filter((p) => p.slug !== product.slug).slice(0, 4),
  };
};
