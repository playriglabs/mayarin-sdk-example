<script lang="ts">
  import HeadlessPay from "@/lib/components/HeadlessPay.svelte";

  let { data } = $props();
</script>

<svelte:head><title>Pay {data.order.id} · BABYMOY</title></svelte:head>

<HeadlessPay order={data.order} />
