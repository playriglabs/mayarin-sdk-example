<script lang="ts">
  import ProductCard from "@/lib/components/ProductCard.svelte";

  let { data } = $props();

  const href = (category: string | null) => {
    const q = new URLSearchParams();
    if (category) q.set("category", category);
    if (data.store) q.set("store", data.store);
    return `/shop${q.size ? `?${q}` : ""}`;
  };
  const pill = (active: boolean) =>
    `h-10 rounded-full px-5 text-[15px] inline-flex items-center transition ${active ? "bg-ink text-white" : "bg-soft hover:bg-line"}`;
  const storeName = $derived(data.stores.find((s) => s.slug === data.store)?.name);
</script>

<svelte:head><title>Shop · BABYMOY</title></svelte:head>

<section class="mx-auto max-w-[1440px] px-5 pt-14 sm:px-10">
  <h1 class="text-[48px] font-medium tracking-[-0.03em] sm:text-[64px]">{storeName ?? "Shop all."}</h1>
  <div class="mt-8 flex flex-wrap gap-2">
    <a href={href(null)} class={pill(!data.category)}>All</a>
    {#each data.filters as f (f.id)}
      <a href={href(f.id)} class={pill(data.category === f.id)}>{f.label}</a>
    {/each}
  </div>
  {#if data.products.length === 0}
    <p class="mt-16 text-center text-muted">Nothing here yet.</p>
  {:else}
    <div class="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
      {#each data.products as product (product.slug)}<ProductCard {product} />{/each}
    </div>
  {/if}
</section>
