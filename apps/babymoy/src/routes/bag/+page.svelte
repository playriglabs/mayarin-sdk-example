<script lang="ts">
  import { Minus, Plus, Trash2 } from "@lucide/svelte";
  import { cart } from "@/lib/cart.svelte";
  import { sgd } from "@/lib/money";
</script>

<svelte:head><title>Bag · BABYMOY</title></svelte:head>

<section class="mx-auto max-w-[1100px] px-5 pt-14 sm:px-10">
  <h1 class="text-[48px] font-medium tracking-[-0.03em]">Bag.</h1>
  {#if cart.lines.length === 0}
    <p class="mt-10 text-[19px] text-muted">Your bag is empty. <a href="/shop" class="text-ink underline underline-offset-4">Shop all</a></p>
  {:else}
    <div class="mt-10 grid gap-12 lg:grid-cols-[1fr_380px]">
      <ul class="divide-y divide-line border-y border-line">
        {#each cart.lines as line (line.slug + line.size)}
          <li class="flex gap-5 py-6">
            <a href={`/products/${line.slug}`}><img src={line.product.images[0]} alt="" class="h-[150px] w-[120px] rounded-2xl bg-photo object-cover" /></a>
            <div class="flex flex-1 flex-col">
              <div class="flex justify-between gap-4">
                <a href={`/products/${line.slug}`} class="text-[19px]">{line.product.name}</a>
                <span class="text-[17px]">{sgd(line.total)}</span>
              </div>
              <div class="mt-1 text-muted">Size {line.size} · {sgd(line.product.price)} each</div>
              <div class="mt-auto flex items-center justify-between">
                <div class="inline-flex items-center rounded-full border border-line">
                  <button type="button" class="grid size-10 place-items-center" aria-label="Less" onclick={() => cart.setQty(line, line.qty - 1)}><Minus size={16} /></button>
                  <span class="w-8 text-center">{line.qty}</span>
                  <button type="button" class="grid size-10 place-items-center" aria-label="More" onclick={() => cart.setQty(line, line.qty + 1)}><Plus size={16} /></button>
                </div>
                <button type="button" class="inline-flex items-center gap-1.5 text-muted hover:text-ink" onclick={() => cart.remove(line)}><Trash2 size={17} strokeWidth={1.6} /> Remove</button>
              </div>
            </div>
          </li>
        {/each}
      </ul>
      <aside class="panel h-fit space-y-3 p-6 text-[17px]">
        <div class="flex justify-between"><span>Subtotal</span><span>{sgd(cart.subtotal)}</span></div>
        <div class="flex justify-between text-muted"><span>Delivery ({cart.stores} {cart.stores === 1 ? "store" : "stores"})</span><span>{sgd(cart.delivery)}</span></div>
        <div class="flex justify-between border-t border-line pt-3 text-[20px] font-medium"><span>Total</span><span>{sgd(cart.total)}</span></div>
        <a href="/checkout" class="btn mt-3 w-full">Checkout</a>
      </aside>
    </div>
  {/if}
</section>
