<script lang="ts">
  import { openCheckout } from "@mayarin/sdk/embed";
  import { formatMoney, type OrderStatus } from "@repo/core";
  import { match } from "@repo/core/fp";
  import { request, type PublicOrder } from "@repo/mayarin/client";

  let { initial }: { initial: PublicOrder } = $props();
  // Seeded from the server render, then refreshed by polling.
  // svelte-ignore state_referenced_locally
  let order = $state(initial);

  const label = (status: OrderStatus) =>
    match(status)
      .with("PENDING", () => "Waiting for payment")
      .with("PAID", () => "Paid. Your stores are packing it")
      .with("COMPLETED", () => "Delivered")
      .with("FAILED", () => "Payment failed")
      .with("EXPIRED", () => "Payment expired")
      .exhaustive();

  const refresh = () =>
    request<PublicOrder>(`/api/orders/${order.id}`)
      .then((next) => (order = next))
      .catch(() => undefined);

  $effect(() => {
    if (order.status !== "PENDING") return;
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
  });

  function pay() {
    if (!order.checkoutUrl) return;
    if (order.mock) {
      window.location.href = order.checkoutUrl;
      return;
    }
    openCheckout(new URL(order.checkoutUrl, window.location.href).href, { onSuccess: refresh, onFailed: refresh, onClose: refresh });
  }

  const money = (n: number) => formatMoney(n, order.currency);
</script>

<div class="mx-auto max-w-[560px] space-y-6">
  <div>
    <div class="text-sm text-muted">Order <span class="font-mono">{order.id}</span> · {new Date(order.createdAt).toLocaleString("en-SG")}</div>
    <h1 class="mt-1 text-[36px] font-medium leading-tight tracking-tight">{label(order.status)}</h1>
  </div>
  <div class="panel divide-y divide-line px-6">
    {#each order.lines as line (line.sku)}
      <div class="flex justify-between gap-4 py-4 text-[15px]">
        <span>{line.quantity} × {line.name}</span>
        <span class="shrink-0">{money(line.unitPrice * line.quantity)}</span>
      </div>
    {/each}
    <div class="flex justify-between py-4 text-[19px] font-medium">
      <span>Total</span><span>{money(order.total)}</span>
    </div>
  </div>
  {#if order.status === "PENDING"}
    {#if order.checkoutUrl}
      <button type="button" class="btn w-full" onclick={pay}>Pay now</button>
    {:else}
      <a href={`/pay/${order.id}`} class="btn w-full">Continue to payment</a>
    {/if}
  {/if}
  <div class="text-center"><a href="/shop" class="text-[15px] text-muted hover:text-ink">Continue shopping</a></div>
</div>
