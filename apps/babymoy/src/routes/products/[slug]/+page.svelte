<script lang="ts">
  import { ChevronDown, ChevronRight, MessageCircle } from "@lucide/svelte";
  import { slide } from "svelte/transition";
  import { cart } from "@/lib/cart.svelte";
  import { DELIVERY_PER_STORE } from "@/lib/catalog";
  import ProductCard from "@/lib/components/ProductCard.svelte";
  import { sgd } from "@/lib/money";

  let { data } = $props();
  const product = $derived(data.product);

  let size = $state<string>();
  let guideOpen = $state(false);
  let detailsOpen = $state(false);
  $effect(() => {
    // Reset the choice when navigating between products.
    void product.slug;
    size = product.sizes.length === 1 && product.sizes[0]!.inStock ? product.sizes[0]!.label : undefined;
  });

  const soldOut = $derived(product.sizes.every((s) => !s.inStock));
  const withDelivery = $derived(product.price + DELIVERY_PER_STORE);
  const whatsapp = $derived(`https://wa.me/6580000000?text=${encodeURIComponent(`Hi BABYMOY, a question about ${product.name}`)}`);
  const add = () => size && cart.add({ slug: product.slug, size, qty: 1 });
</script>

<svelte:head><title>{product.name} · BABYMOY</title></svelte:head>

<div class="mx-auto max-w-[1440px] px-5 sm:px-10">
  <nav class="flex items-center gap-2 py-8 text-[16px] text-muted">
    <a href="/" class="hover:text-ink">Home</a><ChevronRight size={16} />
    <a href={`/shop?category=${data.category.id}`} class="hover:text-ink">{data.category.label}</a><ChevronRight size={16} />
    <span class="truncate text-ink">{product.name}</span>
  </nav>

  <div class="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
    <div class="grid grid-cols-2 gap-3 self-start">
      {#each product.images as src, i (src)}
        <div class={`overflow-hidden rounded-[24px] bg-photo ${product.images.length === 1 || (i === 0 && product.images.length % 2 === 1) ? "col-span-2" : ""}`}>
          <img {src} alt={i === 0 ? product.name : ""} class="aspect-[4/5] w-full object-cover" />
        </div>
      {/each}
    </div>

    <div class="lg:sticky lg:top-28 lg:self-start">
      <h1 class="text-[40px] leading-[1.08] font-medium tracking-[-0.025em] sm:text-[52px]">{product.name}</h1>
      <div class="mt-4 text-[22px]">{sgd(product.price)}</div>
      <p class="mt-3 text-[19px] text-muted">{product.tagline}</p>
      <a href={`/shop?store=${data.store.slug}`} class="mt-2 inline-block text-[15px] underline-offset-4 hover:underline">Sold by {data.store.name}</a>

      <h2 class="mt-10 text-[17px]">Size</h2>
      <div id="sizes" tabindex="-1" class="mt-3 grid grid-cols-2 gap-3 outline-none">
        {#each product.sizes as s (s.label)}
          <button
            type="button"
            disabled={!s.inStock}
            onclick={() => (size = s.label)}
            class={`rounded-[20px] border px-5 py-4 text-left transition ${
              size === s.label ? "border-ink ring-1 ring-ink" : s.inStock ? "border-line hover:border-ink/50" : "cursor-not-allowed border-line bg-soft text-muted"
            }`}
          >
            <div class="text-[19px] font-medium">{s.label}</div>
            <div class="mt-0.5 text-[15px] text-muted">{s.fit}</div>
            {#if !s.inStock}<div class="text-[15px] text-muted">Sold out</div>{/if}
          </button>
        {/each}
      </div>

      <div class="panel mt-3">
        <button type="button" class="flex w-full items-center justify-between px-6 py-4 text-[17px]" onclick={() => (guideOpen = !guideOpen)} aria-expanded={guideOpen}>
          Size guide <ChevronDown size={20} class={`transition ${guideOpen ? "rotate-180" : ""}`} />
        </button>
        {#if guideOpen}
          <div class="px-6 pb-6" transition:slide={{ duration: 200 }}>
            <table class="w-full text-[15px]">
              <thead>
                <tr class="border-b border-line text-left">
                  <th class="py-3 font-normal text-muted">Centimetres</th>
                  {#each data.guide.columns as c (c)}<th class="py-3 text-center font-medium">{c}</th>{/each}
                </tr>
              </thead>
              <tbody>
                {#each data.guide.rows as row (row.label)}
                  <tr class="border-b border-line last:border-0">
                    <td class="py-3 pr-3 text-muted">{row.label}</td>
                    {#each row.values as value, i (i)}<td class="py-3 text-center">{value}</td>{/each}
                  </tr>
                {/each}
              </tbody>
            </table>
            <div class="mt-4 space-y-1 text-[14px] text-muted">
              {#each data.guide.notes as note (note)}<p>{note}</p>{/each}
            </div>
          </div>
        {/if}
      </div>

      <button type="button" class="btn mt-6 w-full" disabled={soldOut} onclick={() => (size ? add() : document.getElementById("sizes")?.focus())}>
        {soldOut ? "Sold out" : size ? `Add to bag · ${sgd(product.price)}` : "Choose a size"}
      </button>

      <a href={whatsapp} target="_blank" rel="noreferrer" class="panel mt-6 flex items-center gap-3 px-6 py-4 text-[17px]">
        <MessageCircle size={22} class="text-[#25d366]" />
        <span class="flex-1">Questions? Ask us on WhatsApp</span>
        <ChevronRight size={18} class="text-muted" />
      </a>

      <h2 class="mt-10 text-[17px]">How you pay</h2>
      <div class="panel mt-3 divide-y divide-line">
        <div class="px-6 py-5">
          <div class="flex items-baseline justify-between">
            <span class="text-[19px]">Stablecoin transfer</span>
            <span class="text-[16px] text-muted">{sgd(withDelivery)} total</span>
          </div>
          <div class="mt-2 flex justify-between text-[16px] text-muted"><span>{product.name}</span><span class="text-ink">{sgd(product.price)}</span></div>
          <div class="mt-1 flex justify-between text-[16px] text-muted"><span>Delivery from {data.store.name}</span><span class="text-ink">{sgd(DELIVERY_PER_STORE)}</span></div>
          <p class="mt-2 text-[14px] text-muted">Send stablecoins from any wallet. Priced in SGD, locked when you confirm.</p>
        </div>
        <div class="px-6 py-5">
          <div class="flex items-baseline justify-between">
            <span class="text-[19px]">Mayarin checkout</span>
            <span class="text-[16px] text-muted">{sgd(withDelivery)} total</span>
          </div>
          <p class="mt-2 text-[16px] text-muted">Pay in a secure Mayarin window with your wallet or a local method where offered.</p>
        </div>
      </div>

      <div class="mt-3 border-b border-line">
        <button type="button" class="flex w-full items-center justify-between py-5 text-[17px]" onclick={() => (detailsOpen = !detailsOpen)} aria-expanded={detailsOpen}>
          Details <ChevronDown size={20} class={`transition ${detailsOpen ? "rotate-180" : ""}`} />
        </button>
        {#if detailsOpen}
          <div class="pb-6 text-[16px] text-muted" transition:slide={{ duration: 200 }}>
            <p>{product.description}</p>
            <ul class="mt-3 list-disc space-y-1 pl-5">
              {#each product.details as d (d)}<li>{d}</li>{/each}
            </ul>
          </div>
        {/if}
      </div>
    </div>
  </div>

  {#if data.more.length}
    <section class="mt-24">
      <h2 class="text-[36px] font-medium tracking-[-0.025em]">More from {data.store.name}.</h2>
      <div class="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
        {#each data.more as p (p.slug)}<ProductCard product={p} />{/each}
      </div>
    </section>
  {/if}
</div>
