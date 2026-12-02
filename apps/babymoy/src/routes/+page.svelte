<script lang="ts">
  import { ChevronRight } from "@lucide/svelte";
  import { getProducts, getStores, productsOf } from "@/lib/catalog";
  import ProductCard from "@/lib/components/ProductCard.svelte";
  import { sgd } from "@/lib/money";

  // Whatever the merchant lists in src/data/catalog.json: first three are featured.
  const products = getProducts();
  const firsts = products.slice(0, 3);
  const from = Math.min(...products.map((p) => p.price));
  const newIn = products.slice(3, 11);
  const stores = getStores();
</script>

<section class="mx-auto max-w-[1440px] px-5 pt-16 text-center sm:px-10 sm:pt-24">
  <h1 class="text-[52px] leading-[1.02] font-medium tracking-[-0.03em] sm:text-[88px]">Soft firsts.</h1>
  <p class="mt-5 text-[20px] text-muted sm:text-[24px]">Organic cotton for the first year, from three small Singapore studios.</p>
  <div class="mt-5 flex items-center justify-center gap-4 text-[18px]">
    <span>From {sgd(from)}</span>
  </div>
  <div class="mt-8 flex items-center justify-center gap-7">
    <a href="/shop?category=rompers" class="btn">Shop baby</a>
    <a href="/stores" class="inline-flex items-center gap-1 text-[18px] font-medium">See the stores <ChevronRight size={18} /></a>
  </div>
</section>

{#if firsts[0]}
<section class="mx-auto mt-14 grid max-w-[1440px] gap-3 px-5 sm:grid-cols-[1.9fr_1fr] sm:px-10">
  <a href={`/products/${firsts[0].slug}`} class="overflow-hidden rounded-[28px] bg-photo">
    <img src={firsts[0].images[0]} alt={firsts[0].name} class="h-full max-h-[880px] w-full object-cover" />
  </a>
  <div class="grid gap-3">
    {#each firsts.slice(1) as p (p.slug)}
      <a href={`/products/${p.slug}`} class="overflow-hidden rounded-[28px] bg-photo">
        <img src={p.images[0]} alt={p.name} class="h-full max-h-[434px] w-full object-cover" />
      </a>
    {/each}
  </div>
</section>
{/if}

<section class="mx-auto mt-28 max-w-[1440px] px-5 sm:px-10">
  <div class="text-center">
    <h2 class="text-[40px] font-medium tracking-[-0.025em] sm:text-[56px]">Three firsts.</h2>
    <p class="mt-2 text-[20px] text-muted">Same cotton, three ways to start.</p>
  </div>
  <div class="mt-12 grid gap-8 sm:grid-cols-3">
    {#each firsts as product (product.slug)}<ProductCard {product} />{/each}
  </div>
</section>

<section class="mx-auto mt-28 max-w-[1440px] px-5 sm:px-10">
  <div class="text-center">
    <h2 class="text-[40px] font-medium tracking-[-0.025em] sm:text-[56px]">Three studios.</h2>
    <p class="mt-2 text-[20px] text-muted">Small makers, one bag.</p>
  </div>
  <div class="mt-12 grid gap-8 sm:grid-cols-3">
    {#each stores as store (store.slug)}
      <a href={`/stores/${store.slug}`} class="group block">
        <div class="overflow-hidden rounded-[28px] bg-photo">
          <img src={store.cover} alt="" loading="lazy" class="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        </div>
        <div class="mt-4 flex items-baseline justify-between px-1">
          <span class="text-[19px]">{store.name}</span>
          <span class="text-[16px] text-muted">{productsOf(store.slug).length} pieces</span>
        </div>
        <div class="mt-1 px-1 text-[16px] text-muted">{store.tagline} {store.area}.</div>
      </a>
    {/each}
  </div>
</section>

<section class="mx-auto mt-28 max-w-[1440px] px-5 sm:px-10">
  <div class="flex items-end justify-between">
    <h2 class="text-[40px] font-medium tracking-[-0.025em] sm:text-[56px]">New this week.</h2>
    <a href="/shop" class="hidden items-center gap-1 text-[18px] font-medium sm:inline-flex">Shop all <ChevronRight size={18} /></a>
  </div>
  <div class="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
    {#each newIn as product (product.slug)}<ProductCard {product} />{/each}
  </div>
</section>
