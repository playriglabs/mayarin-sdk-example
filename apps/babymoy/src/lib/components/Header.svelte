<script lang="ts">
  import { ShoppingBag } from "@lucide/svelte";
  import { page } from "$app/state";
  import { cart } from "@/lib/cart.svelte";

  const links = [
    { href: "/shop", label: "Shop" },
    { href: "/stores", label: "Stores" },
  ];
</script>

<header class="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
  <div class="mx-auto grid h-[72px] max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-5 sm:px-10">
    <nav class="flex gap-6 text-[15px]">
      {#each links as link (link.href)}
        <a href={link.href} class={page.url.pathname.startsWith(link.href) ? "font-medium" : "text-ink/80 hover:text-ink"}>{link.label}</a>
      {/each}
    </nav>
    <a href="/" class="text-[20px] font-medium tracking-[0.42em] pl-[0.42em]">BABYMOY</a>
    <div class="flex items-center justify-end gap-6 text-[15px]">
      <a href="/track" class="hidden text-ink/80 hover:text-ink sm:block">Track order</a>
      <button type="button" class="relative p-1" aria-label={`Bag, ${cart.count} items`} onclick={() => (cart.open = true)}>
        <ShoppingBag size={24} strokeWidth={1.6} />
        {#if cart.count > 0}
          <span class="absolute -top-1 -right-1.5 grid size-[18px] place-items-center rounded-full bg-ink text-[11px] font-medium text-white">{cart.count}</span>
        {/if}
      </button>
    </div>
  </div>
</header>
