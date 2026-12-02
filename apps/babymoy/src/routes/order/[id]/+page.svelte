<script lang="ts">
  import OrderStatus from "@/lib/components/OrderStatus.svelte";

  let { data } = $props();
</script>

<svelte:head><title>Order {data.order.id} · BABYMOY</title></svelte:head>

<section class="px-5 pt-16"><OrderStatus initial={data.order} /></section>
