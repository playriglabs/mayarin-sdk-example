<script lang="ts">
  import { Check } from "@lucide/svelte";
  import type { FullAutoFill } from "svelte/elements";
  import { startCheckout, messageOf, type CheckoutMode } from "@repo/mayarin/client";
  import { cart } from "@/lib/cart.svelte";
  import { sgd } from "@/lib/money";

  let { data } = $props();

  const methods: { id: CheckoutMode; title: string; desc: string; needsKey?: boolean }[] = [
    { id: "headless", title: "Stablecoin transfer", desc: "Send stablecoins to a one-time address.", needsKey: true },
    { id: "modal", title: "Mayarin checkout", desc: "Pay in a secure window on this page." },
    { id: "tab", title: "Mayarin checkout in a new tab", desc: "Open the payment page in its own tab." },
  ];

  let form = $state({ name: "", email: "", phone: "", address: "", postal: "" });
  // Initial choice only; the payer changes it afterwards.
  // svelte-ignore state_referenced_locally
  let method = $state<CheckoutMode>(data.isMock ? "modal" : "headless");
  let busy = $state(false);
  let error = $state<string>();

  const fields: { key: keyof typeof form; label: string; type?: string; placeholder: string; autocomplete: FullAutoFill; wide?: boolean }[] = [
    { key: "name", label: "Full name", placeholder: "Tan Mei Ling", autocomplete: "name" },
    { key: "phone", label: "Mobile", type: "tel", placeholder: "9123 4567", autocomplete: "tel-national" },
    { key: "email", label: "Email", type: "email", placeholder: "mei@example.com", autocomplete: "email", wide: true },
    { key: "address", label: "Address", placeholder: "Blk 123 Tampines St 11, #04-56", autocomplete: "street-address", wide: true },
    { key: "postal", label: "Postal code", placeholder: "521123", autocomplete: "postal-code" },
  ];

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    busy = true;
    error = undefined;
    try {
      const items = cart.items.map(({ slug, size, qty }) => ({ slug, size, qty }));
      await startCheckout(method, { items, ...form });
      cart.clear();
    } catch (e) {
      error = messageOf(e);
      busy = false;
    }
  }
</script>

<svelte:head><title>Checkout · BABYMOY</title></svelte:head>

<section class="mx-auto max-w-[1200px] px-5 pt-14 sm:px-10">
  <h1 class="text-[48px] font-medium tracking-[-0.03em]">Checkout.</h1>
  {#if cart.lines.length === 0}
    <p class="mt-10 text-[19px] text-muted">Your bag is empty. <a href="/shop" class="text-ink underline underline-offset-4">Shop all</a></p>
  {:else}
    <form class="mt-10 grid gap-12 lg:grid-cols-[1fr_420px]" onsubmit={submit}>
      <div class="space-y-12">
        <fieldset>
          <legend class="text-[22px] font-medium">Delivery</legend>
          <p class="mt-1 text-muted">Singapore addresses only. Each store ships separately within 2 to 4 working days.</p>
          <div class="mt-6 grid gap-4 sm:grid-cols-2">
            {#each fields as f (f.key)}
              <label class={f.wide ? "sm:col-span-2" : ""}>
                <span class="mb-1.5 block text-[15px]">{f.label}</span>
                <input class="field" type={f.type ?? "text"} placeholder={f.placeholder} autocomplete={f.autocomplete} required bind:value={form[f.key]} />
              </label>
            {/each}
          </div>
        </fieldset>

        <fieldset>
          <legend class="text-[22px] font-medium">How you pay</legend>
          <div class="mt-5 space-y-3">
            {#each methods as m (m.id)}
              {@const disabled = m.needsKey && data.isMock}
              <label class={`flex cursor-pointer gap-4 rounded-[20px] border p-5 transition ${method === m.id ? "border-ink ring-1 ring-ink" : "border-line"} ${disabled ? "cursor-not-allowed opacity-50" : ""}`}>
                <input type="radio" name="method" value={m.id} class="sr-only" bind:group={method} {disabled} />
                <span class={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border ${method === m.id ? "border-ink bg-ink text-white" : "border-line"}`}>
                  {#if method === m.id}<Check size={12} strokeWidth={3} />{/if}
                </span>
                <span>
                  <span class="block text-[17px]">{m.title}</span>
                  <span class="block text-[15px] text-muted">{disabled ? "Needs a Mayarin secret key (demo mode)." : m.desc}</span>
                </span>
              </label>
            {/each}
          </div>
        </fieldset>
      </div>

      <aside class="panel h-fit p-6 lg:sticky lg:top-28">
        <h2 class="text-[22px] font-medium">Order</h2>
        <ul class="mt-5 space-y-4">
          {#each cart.lines as line (line.slug + line.size)}
            <li class="flex gap-3">
              <img src={line.product.images[0]} alt="" class="h-[72px] w-[58px] rounded-xl bg-photo object-cover" />
              <div class="min-w-0 flex-1 text-[15px]">
                <div class="truncate">{line.product.name}</div>
                <div class="text-muted">Size {line.size} · Qty {line.qty}</div>
              </div>
              <span class="text-[15px]">{sgd(line.total)}</span>
            </li>
          {/each}
        </ul>
        <div class="mt-6 space-y-2 border-t border-line pt-5 text-[16px]">
          <div class="flex justify-between"><span>Subtotal</span><span>{sgd(cart.subtotal)}</span></div>
          <div class="flex justify-between text-muted"><span>Delivery ({cart.stores} {cart.stores === 1 ? "store" : "stores"})</span><span>{sgd(cart.delivery)}</span></div>
          <div class="flex justify-between pt-2 text-[20px] font-medium"><span>Total</span><span>{sgd(cart.total)}</span></div>
        </div>
        {#if error}<p class="mt-4 text-[15px] text-sale">{error}</p>{/if}
        <button class="btn mt-6 w-full" disabled={busy}>{busy ? "Placing order…" : `Pay ${sgd(cart.total)}`}</button>
        <p class="mt-3 text-center text-[13px] text-muted">Prices in SGD, settled in stablecoins by Mayarin.</p>
      </aside>
    </form>
  {/if}
</section>
