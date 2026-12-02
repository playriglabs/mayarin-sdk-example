<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";

  let id = $state("");
  const notFound = $derived(page.url.searchParams.has("notfound"));
</script>

<svelte:head><title>Track order · BABYMOY</title></svelte:head>

<section class="mx-auto max-w-[520px] px-5 pt-20">
  <h1 class="text-[48px] font-medium tracking-[-0.03em]">Track order.</h1>
  <p class="mt-2 text-[18px] text-muted">Enter the order number from your confirmation, e.g. BM1A2B3C4D5E.</p>
  <form class="mt-8 space-y-4" onsubmit={(e) => (e.preventDefault(), id.trim() && goto(`/order/${encodeURIComponent(id.trim())}`))}>
    {#if notFound}<p class="text-sale">We could not find that order.</p>{/if}
    <input class="field" bind:value={id} placeholder="Order number" required />
    <button class="btn w-full">Track</button>
  </form>
</section>
