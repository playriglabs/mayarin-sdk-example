<script lang="ts">
  import { Minus, Plus, Trash2, X } from "@lucide/svelte";
  import { fade, fly } from "svelte/transition";
  import { cart } from "@/lib/cart.svelte";
  import { DELIVERY_PER_STORE } from "@/lib/catalog";
  import { sgd } from "@/lib/money";

  const close = () => (cart.open = false);
</script>

<svelte:window onkeydown={(e) => e.key === "Escape" && close()} />

{#if cart.open}
  <button type="button" aria-label="Close bag" class="fixed inset-0 z-40 bg-ink/30" transition:fade={{ duration: 180 }} onclick={close}></button>
  <aside
    class="fixed inset-y-0 right-0 z-50 flex w-full max-w-[460px] flex-col bg-white shadow-2xl"
    transition:fly={{ x: 460, duration: 260 }}
    aria-label="Bag"
  >
    <div class="flex items-center justify-between border-b border-line px-6 py-5">
      <h2 class="text-[24px] font-medium">Bag</h2>
      <button type="button" onclick={close} aria-label="Close"><X size={22} strokeWidth={1.6} /></button>
    </div>

    <div class="flex-1 overflow-y-auto px-6 py-5">
      {#if cart.lines.length === 0}
        <p class="pt-10 text-center text-muted">Your bag is empty.</p>
        <div class="mt-6 text-center"><a href="/shop" class="btn btn-sm" onclick={close}>Start shopping</a></div>
      {:else}
        <ul class="space-y-5">
          {#each cart.lines as line (line.slug + line.size)}
            <li class="flex gap-4">
              <a href={`/products/${line.slug}`} onclick={close} class="shrink-0">
                <img src={line.product.images[0]} alt="" class="h-[96px] w-[76px] rounded-xl bg-photo object-cover" />
              </a>
              <div class="min-w-0 flex-1">
                <div class="flex items-start justify-between gap-3">
                  <a href={`/products/${line.slug}`} onclick={close} class="font-medium leading-snug">{line.product.name}</a>
                  <button type="button" class="text-muted hover:text-ink" aria-label="Remove" onclick={() => cart.remove(line)}>
                    <Trash2 size={18} strokeWidth={1.6} />
                  </button>
                </div>
                <div class="mt-1 text-sm text-muted">Size {line.size}</div>
                <div class="mt-2 flex items-center justify-between">
                  <div class="inline-flex items-center rounded-full border border-line">
                    <button type="button" class="grid size-8 place-items-center" aria-label="Less" onclick={() => cart.setQty(line, line.qty - 1)}><Minus size={14} /></button>
                    <span class="w-6 text-center text-sm">{line.qty}</span>
                    <button type="button" class="grid size-8 place-items-center" aria-label="More" onclick={() => cart.setQty(line, line.qty + 1)}><Plus size={14} /></button>
                  </div>
                  <span class="text-[15px]">{sgd(line.total)}</span>
                </div>
              </div>
            </li>
          {/each}
        </ul>
      {/if}
    </div>

    {#if cart.lines.length > 0}
      <div class="border-t border-line px-6 py-5">
        <div class="flex items-center justify-between text-[19px]">
          <span>Subtotal</span>
          <span class="font-medium">{sgd(cart.subtotal)}</span>
        </div>
        <p class="mt-3 text-[15px] leading-relaxed text-muted">
          Delivery {sgd(DELIVERY_PER_STORE)} per store ({cart.stores} {cart.stores === 1 ? "store" : "stores"}). Pay in stablecoins through Mayarin.
        </p>
        <a href="/checkout" class="btn mt-5 w-full" onclick={close}>Checkout</a>
        <a href="/bag" class="mt-3 block py-2 text-center text-[15px] text-muted hover:text-ink" onclick={close}>View bag</a>
      </div>
    {/if}
  </aside>
{/if}
