<script lang="ts">
  import { ChevronRight } from "@lucide/svelte";
  import { getStores, productsOf } from "@/lib/catalog";

  const stores = getStores();
</script>

<svelte:head><title>Stores · BABYMOY</title></svelte:head>

<section class="mx-auto max-w-[1440px] px-5 pt-14 sm:px-10">
  <h1 class="text-[48px] font-medium tracking-[-0.03em] sm:text-[64px]">Stores.</h1>
  <p class="mt-2 text-[20px] text-muted">Every piece on BABYMOY comes from one of these studios.</p>
  <div class="mt-12 space-y-16">
    {#each stores as store (store.slug)}
      <div>
        <div class="flex items-end justify-between">
          <div>
            <h2 class="text-[32px] font-medium tracking-tight">{store.name}</h2>
            <p class="text-[17px] text-muted">{store.tagline} {store.area}.</p>
          </div>
          <a href={`/stores/${store.slug}`} class="inline-flex items-center gap-1 text-[17px] font-medium">Visit <ChevronRight size={18} /></a>
        </div>
        <div class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {#each productsOf(store.slug).slice(0, 4) as p (p.slug)}
            <a href={`/products/${p.slug}`} class="overflow-hidden rounded-[24px] bg-photo">
              <img src={p.images[0]} alt={p.name} loading="lazy" class="aspect-[4/5] w-full object-cover" />
            </a>
          {/each}
        </div>
      </div>
    {/each}
  </div>
</section>
