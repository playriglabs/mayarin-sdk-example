<script lang="ts">
  import "@/app.css";
  import { onMount } from "svelte";
  import { cart } from "@/lib/cart.svelte";
  import CartDrawer from "@/lib/components/CartDrawer.svelte";
  import Header from "@/lib/components/Header.svelte";

  let { data, children } = $props();
  onMount(() => cart.load());
</script>

<svelte:head><title>BABYMOY · Clothes for little ones</title></svelte:head>

{#if data.isMock}
  <div class="bg-soft py-2 text-center text-[13px] text-muted">Demo mode: BABYMOY_MAYARIN_SECRET_KEY is not set, payments are simulated.</div>
{/if}
<Header />
<main>{@render children()}</main>
<CartDrawer />
<footer class="mt-28 border-t border-line">
  <div class="mx-auto grid max-w-[1440px] gap-8 px-5 py-12 text-[15px] text-muted sm:grid-cols-3 sm:px-10">
    <div>
      <div class="text-ink tracking-[0.42em]">BABYMOY</div>
      <p class="mt-3 max-w-xs">A small marketplace for baby and kids clothing from independent Singapore studios.</p>
    </div>
    <div class="space-y-2">
      <a href="/shop" class="block hover:text-ink">Shop all</a>
      <a href="/stores" class="block hover:text-ink">Stores</a>
      <a href="/track" class="block hover:text-ink">Track an order</a>
    </div>
    <p>Prices in SGD. Paid in stablecoins through Mayarin.</p>
  </div>
</footer>
