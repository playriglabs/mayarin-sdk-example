<script lang="ts">
  import { ArrowLeft, Check, CircleCheck, Clock, Copy, LoaderCircle, Lock, TriangleAlert, Truck } from "@lucide/svelte";
  import QRCode from "qrcode";
  import type { ChainId, OnChainAssetCode } from "@mayarin/sdk";
  import { formatMoney, type Currency, type OrderLine } from "@repo/core";
  import { messageOf, request, type PayState } from "@repo/mayarin/client";
  import TokenIcon from "@/lib/components/TokenIcon.svelte";

  type Summary = { id: string; total: number; currency: Currency; lines: (OrderLine & { image?: string })[] };
  let { order }: { order: Summary } = $props();

  const endpoint = $derived(`/api/pay/${order.id}`);
  const money = (n: number) => formatMoney(n, order.currency);
  const settled = (status: PayState["status"]) => ["SELECT", "COMPLETED", "FAILED", "EXPIRED"].includes(status);
  const waiting = (status: PayState["status"]) => ["CREATED", "CONFIRMED", "PROCESSING"].includes(status);

  let pay = $state<PayState>();
  let error = $state<string>();
  let qr = $state<string>();
  let chain = $state<ChainId>();
  let asset = $state<OnChainAssetCode>();
  let busy = $state(false);
  let generation = $state(0);
  let copied = $state<string>();
  let now = $state(Date.now());

  const deposit = $derived(pay && "deposit" in pay ? pay.deposit : null);
  const expiresAt = $derived(pay && "expiresAt" in pay ? new Date(pay.expiresAt).getTime() : 0);
  const left = $derived(Math.max(0, Math.floor((expiresAt - now) / 1000)));
  const countdown = $derived(`${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`);
  const rail = $derived(pay?.status === "SELECT" ? pay.rails.find((r) => r.chain === chain) : undefined);
  const step = $derived(!pay || pay.status === "SELECT" ? 0 : pay.status === "COMPLETED" ? 2 : 1);
  const cta = $derived(
    busy ? "Locking your price…" : !chain ? "Select a network" : !asset ? "Select a coin" : `Continue with ${asset} on ${rail?.label ?? chain}`,
  );
  const steps = ["Choose", "Send", "Done"];

  // Poll our backend (which reads Mayarin) until the payer must act or the payment is over.
  $effect(() => {
    void generation;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const data = await request<PayState>(endpoint);
        if (stop) return;
        pay = data;
        error = undefined;
        if (settled(data.status)) return;
      } catch (e) {
        if (!stop) error = messageOf(e);
      }
      if (!stop) timer = setTimeout(poll, 3000);
    };
    poll();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  });

  $effect(() => {
    const t = setInterval(() => (now = Date.now()), 1000);
    return () => clearInterval(t);
  });

  $effect(() => {
    const uri = deposit?.uri ?? deposit?.address;
    if (uri) QRCode.toDataURL(uri, { margin: 1, width: 440 }).then((url) => (qr = url));
  });

  const act = async (init: RequestInit & { json?: unknown }, after?: () => void) => {
    busy = true;
    error = undefined;
    try {
      await request(endpoint, init);
      after?.();
      pay = undefined;
      generation++;
    } catch (e) {
      error = messageOf(e);
    }
    busy = false;
  };

  const pickChain = (r: NonNullable<typeof rail>) => {
    chain = r.chain;
    asset = r.assets.length === 1 ? r.assets[0]!.code : r.assets.some((a) => a.code === asset) ? asset : undefined;
  };
  const start = () => chain && asset && act({ method: "POST", json: { chain, asset } });
  const changeRail = () => act({ method: "DELETE" }, () => ((qr = undefined), (asset = undefined)));
  const simulate = () => act({ method: "PUT" });
  const copy = (key: string, text: string) =>
    navigator.clipboard.writeText(text).then(() => {
      copied = key;
      setTimeout(() => (copied = undefined), 1500);
    });
  const card = (active: boolean) =>
    `flex w-full items-center gap-3 rounded-[18px] border bg-white px-4 py-3.5 text-left transition ${active ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink/40"}`;
</script>

<section class="mx-auto max-w-[1100px] px-5 pt-10 sm:px-10">
  <a href="/shop" class="inline-flex items-center gap-1.5 text-[15px] text-muted hover:text-ink"><ArrowLeft size={16} /> Continue shopping</a>
  <div class="mt-4 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 class="text-[40px] leading-tight font-medium tracking-[-0.03em] sm:text-[48px]">Pay with crypto.</h1>
      <p class="mt-1 text-muted">Order <span class="font-mono text-ink">{order.id}</span></p>
    </div>
    <ol class="flex items-center gap-2 text-[14px]">
      {#each steps as label, i (label)}
        <li class={`inline-flex items-center gap-2 ${i <= step ? "text-ink" : "text-muted"}`}>
          <span class={`grid size-6 place-items-center rounded-full text-[12px] ${i < step ? "bg-ink text-white" : i === step ? "border border-ink" : "border border-line"}`}>
            {#if i < step}<Check size={13} strokeWidth={3} />{:else}{i + 1}{/if}
          </span>
          {label}
        </li>
        {#if i < steps.length - 1}<span class="h-px w-5 bg-line"></span>{/if}
      {/each}
    </ol>
  </div>

  <div class="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
    <div>
      {#if !pay}
        <div class="panel flex items-center justify-center gap-2 p-16 text-muted">
          {#if error}<TriangleAlert size={18} /> {error}{:else}<LoaderCircle size={18} class="animate-spin" /> Loading payment options…{/if}
        </div>
      {:else if pay.status === "SELECT"}
        <div class="space-y-8">
          <fieldset>
            <legend class="text-[20px] font-medium">Network</legend>
            <p class="mt-1 text-[15px] text-muted">The chain your wallet sends from.</p>
            <div class="mt-4 grid gap-3 sm:grid-cols-2">
              {#each pay.rails as r (r.chain)}
                <button type="button" class={card(chain === r.chain)} aria-pressed={chain === r.chain} onclick={() => pickChain(r)}>
                  <TokenIcon src={r.iconUrl} name={r.label} size={28} />
                  <span class="min-w-0 flex-1">
                    <span class="block text-[16px]">{r.label}</span>
                    <span class="block truncate text-[13px] text-muted">{r.assets.map((a) => a.code).join(" · ")}</span>
                  </span>
                  {#if chain === r.chain}<CircleCheck size={20} class="text-ink" />{/if}
                </button>
              {/each}
            </div>
          </fieldset>

          <fieldset disabled={!rail} class={rail ? "" : "opacity-40"}>
            <legend class="text-[20px] font-medium">Coin</legend>
            <p class="mt-1 text-[15px] text-muted">{rail ? `Available on ${rail.label}.` : "Pick a network first."}</p>
            <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {#each rail?.assets ?? [] as a (a.code)}
                <button type="button" class={card(asset === a.code)} aria-pressed={asset === a.code} onclick={() => (asset = a.code)}>
                  <TokenIcon src={a.iconUrl} name={a.code} size={28} />
                  <span class="flex-1 text-[16px]">{a.code}</span>
                  {#if asset === a.code}<CircleCheck size={20} class="text-ink" />{/if}
                </button>
              {/each}
            </div>
          </fieldset>

          <div>
            <button type="button" class="btn w-full" disabled={!chain || !asset || busy} onclick={start}>{cta}</button>
            <p class="mt-3 flex items-center justify-center gap-1.5 text-center text-[13px] text-muted">
              <Lock size={13} /> Your price in {asset ?? "stablecoins"} is locked for 15 minutes once you continue.
            </p>
          </div>
        </div>
      {:else if waiting(pay.status) && deposit}
        <div class="panel p-6 sm:p-8">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[14px]">
              <TokenIcon src={deposit.assetIconUrl} name={deposit.asset} />
              {deposit.asset}
              <span class="text-muted">on</span>
              <TokenIcon src={deposit.chainIconUrl} name={deposit.chainLabel} />
              {deposit.chainLabel}
            </div>
            <div class={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[14px] ${left < 120 ? "bg-sale/10 text-sale" : "bg-white"}`}>
              <Clock size={15} /> <span class="font-mono">{countdown}</span>
            </div>
          </div>

          <div class="mt-6 grid items-center gap-6 sm:grid-cols-[220px_1fr]">
            <div class="mx-auto rounded-2xl bg-white p-3">
              {#if qr}<img src={qr} alt="Deposit QR code" width="196" height="196" />{:else}<div class="size-[196px]"></div>{/if}
            </div>
            <div class="space-y-3">
              {#each [{ key: "amount", label: "Send exactly", value: `${deposit.amount} ${deposit.asset}`, raw: deposit.amount }, { key: "address", label: "To this address", value: deposit.address, raw: deposit.address }] as row (row.key)}
                <button type="button" class="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left" onclick={() => copy(row.key, row.raw)}>
                  <span class="min-w-0 flex-1">
                    <span class="block text-[12px] text-muted">{row.label}</span>
                    <span class={`block ${row.key === "address" ? "font-mono text-[13px] break-all" : "text-[22px] font-medium"}`}>{row.value}</span>
                  </span>
                  <span class="text-muted" aria-label={`Copy ${row.label}`}>
                    {#if copied === row.key}<Check size={18} />{:else}<Copy size={18} strokeWidth={1.6} />{/if}
                  </span>
                </button>
              {/each}
            </div>
          </div>

          <p class="mt-5 flex gap-2 rounded-2xl bg-white px-4 py-3 text-[14px] text-muted">
            <TriangleAlert size={17} class="mt-0.5 shrink-0 text-ink" />
            <span>Send only <b class="text-ink">{deposit.asset}</b> on <b class="text-ink">{deposit.chainLabel}</b>. Other coins or networks will not arrive.</span>
          </p>

          <div class="mt-5 flex items-center gap-2 text-[15px]">
            <LoaderCircle size={17} class="animate-spin text-muted" />
            {#if Number(deposit.received) === 0}
              Waiting for your transfer. This page updates by itself.
            {:else}
              Received {deposit.received} {deposit.asset}, waiting for confirmations. Send any shortfall before the timer ends.
            {/if}
          </div>

          {#if Number(deposit.received) === 0}
            <div class="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5 text-[14px]">
              <button type="button" class="underline-offset-4 hover:underline disabled:opacity-40" disabled={busy} onclick={changeRail}>Change network or coin</button>
              {#if pay.canSimulate}
                <button type="button" class="text-muted hover:text-ink disabled:opacity-40" disabled={busy} onclick={simulate}>Simulate payment (testnet)</button>
              {/if}
            </div>
          {/if}
        </div>
      {:else if pay.status === "COMPLETED"}
        <div class="panel p-10 text-center">
          <CircleCheck size={44} strokeWidth={1.4} class="mx-auto" />
          <p class="mt-4 text-[24px] font-medium">Payment received.</p>
          <p class="mt-1 text-muted">Your stores are packing your order.</p>
          <a href={`/order/${order.id}`} class="btn mt-6">View order</a>
        </div>
      {:else if pay.status === "FAILED" || pay.status === "EXPIRED"}
        <div class="panel p-10 text-center">
          <TriangleAlert size={40} strokeWidth={1.4} class="mx-auto" />
          <p class="mt-4 text-[22px] font-medium">{pay.status === "FAILED" ? "The payment did not go through." : "This payment expired."}</p>
          <p class="mt-1 text-muted">Nothing was charged for this attempt.</p>
          <a href={pay.retryHref} class="btn mt-6">Start a new payment</a>
        </div>
      {:else}
        <div class="panel flex items-center justify-center gap-2 p-16"><LoaderCircle size={18} class="animate-spin" /> Funds received, waiting for network confirmation…</div>
      {/if}

      {#if error && pay}<p class="mt-4 text-[14px] text-sale">{error}</p>{/if}
    </div>

    <aside class="panel h-fit p-6 lg:sticky lg:top-28">
      <h2 class="text-[20px] font-medium">Order summary</h2>
      <ul class="mt-5 space-y-4">
        {#each order.lines as line (line.sku)}
          <li class="flex items-center gap-3">
            {#if line.image}
              <img src={line.image} alt="" class="h-[64px] w-[52px] shrink-0 rounded-xl bg-photo object-cover" />
            {:else}
              <span class="grid h-[64px] w-[52px] shrink-0 place-items-center rounded-xl bg-white text-muted"><Truck size={20} strokeWidth={1.5} /></span>
            {/if}
            <div class="min-w-0 flex-1 text-[15px]">
              <div class="truncate">{line.name}</div>
              {#if line.quantity > 1}<div class="text-muted">{money(line.unitPrice)} × {line.quantity}</div>{/if}
            </div>
            <span class="text-[15px]">{money(line.unitPrice * line.quantity)}</span>
          </li>
        {/each}
      </ul>
      <div class="mt-5 flex justify-between border-t border-line pt-4 text-[20px] font-medium">
        <span>Total</span><span>{money(order.total)}</span>
      </div>
      <p class="mt-2 text-[13px] text-muted">Priced in SGD. You pay the stablecoin equivalent.</p>
    </aside>
  </div>
</section>
