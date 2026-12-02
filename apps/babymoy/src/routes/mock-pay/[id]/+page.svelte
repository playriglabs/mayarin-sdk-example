<script lang="ts">
  import { formatMoney } from "@repo/core";

  let { data } = $props();
</script>

<section class="mx-auto max-w-[460px] px-5 pt-20 text-center">
  <p class="text-[13px] font-medium tracking-[0.2em] text-muted">SIMULATED MAYARIN CHECKOUT</p>
  <h1 class="mt-4 text-[28px] font-medium">{data.title}</h1>
  <div class="mt-2 text-[36px] font-medium">{formatMoney(data.total, data.currency)}</div>
  <form method="post" action={`/api/mock-pay/${data.id}`} class="mt-8">
    <button class="btn w-full">Pay (simulated)</button>
  </form>
</section>
