<script lang="ts">
  import { inStockLabels, type Product } from "@/lib/catalog";
  import { sgd } from "@/lib/money";

  let { product }: { product: Product } = $props();
  const stock = $derived(inStockLabels(product));
</script>

<a href={`/products/${product.slug}`} class="group block @container" data-search={`${product.name} ${product.category}`.toLowerCase()}>
  <div class="overflow-hidden rounded-[28px] bg-photo">
    <img
      src={product.images[0]}
      alt={product.name}
      loading="lazy"
      class="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
    />
  </div>
  <div class="mt-4 flex items-start justify-between gap-3 px-1">
    <div class="text-[14px] leading-snug @min-[400px]:text-[17px]">{product.name}</div>
  </div>
  <div class="mt-1 flex items-baseline justify-between gap-3 px-1 text-muted">
    <span class="shrink-0 text-[16px]">{sgd(product.price)}</span>
    <span class="min-w-0 truncate text-right text-[13px]" title={stock ? `${stock} in stock` : "Sold out"}>{stock ? `${stock} in stock` : "Sold out"}</span>
  </div>
</a>
