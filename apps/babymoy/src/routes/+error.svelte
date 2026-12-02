<script lang="ts">
  import { page } from "$app/state";
</script>

<svelte:head><title>{page.status} · BABYMOY</title></svelte:head>

<section class="mx-auto max-w-[560px] px-5 pt-28 text-center">
  <p class="text-[15px] text-muted">{page.status}</p>
  <h1 class="mt-2 text-[48px] font-medium tracking-[-0.03em]">{page.status === 404 ? "Nothing here." : "Something went wrong."}</h1>
  <p class="mt-3 text-[18px] text-muted">{page.error?.message}</p>
  <a href="/shop" class="btn mt-8">Back to the shop</a>
</section>
