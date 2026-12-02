import { MayarinWebhookError } from "@mayarin/sdk";
import {
  createOrder,
  fail,
  json,
  readJson,
  redirect,
  toPublicOrder,
  type Handler,
  type Order,
  type OrderDraft,
} from "@repo/core";
import { O, R, match, P, tryAsync, type Option, type Result } from "@repo/core/fp";
import type { OrderStore } from "@repo/core/store";
import type { Currency } from "@repo/core";
import type { MayarinEnv } from "./config";
import { apiStatus, describeError } from "./errors";
import { createGateway } from "./gateway";

export type CheckoutMode = "headless" | "hosted";

export interface CommerceKitOptions {
  env: MayarinEnv;
  store: OrderStore;
  /** Order id prefix, e.g. "GF". */
  orderPrefix: string;
  /** Currency the catalog prices in. Default IDR. */
  currency?: Currency;
  /** Language of error messages sent to the browser. Default "id". */
  locale?: KitLocale;
  /** Validate a checkout request and price it from the server catalog. Never trust client prices. */
  buildDraft: (body: unknown) => Result<OrderDraft, string> | Promise<Result<OrderDraft, string>>;
}

const MESSAGES = {
  id: {
    headlessNeedsKey: "Headless checkout butuh MAYARIN_SECRET_KEY",
    createFailed: "Gagal membuat pembayaran, coba lagi",
    statusFailed: "Gagal membaca status pembayaran",
    orderClosed: "Order sudah selesai",
    railsFailed: "Gagal membaca jaringan",
    railUnavailable: "Chain atau asset tidak tersedia",
    paymentUnderway: "Pembayaran sudah berjalan, tidak bisa diganti",
    cancelFailed: "Gagal mengganti jaringan",
    simulateFailed: "Simulasi deposit gagal",
  },
  en: {
    headlessNeedsKey: "Stablecoin transfer needs a Mayarin secret key",
    createFailed: "Could not create the payment, please try again",
    statusFailed: "Could not read the payment status",
    orderClosed: "This order is already closed",
    railsFailed: "Could not load networks",
    railUnavailable: "That network or asset is not available",
    paymentUnderway: "A payment is already under way and cannot be changed",
    cancelFailed: "Could not change the network",
    simulateFailed: "Simulated deposit failed",
  },
} as const;

export type KitLocale = keyof typeof MESSAGES;

const id = (params: Record<string, string | undefined>) => params.id ?? "";

/**
 * Everything an app needs for Mayarin checkout: order store, gateway and the API route
 * handlers. Route files in each app only re-export these handlers.
 */
export function createCommerceKit({ env, store, orderPrefix, currency = "IDR", locale = "id", buildDraft }: CommerceKitOptions) {
  const gateway = createGateway(env);
  const t = MESSAGES[locale];

  /** Intent id lives in the hosted checkout URL: /checkout/pay/pi_XXXX?t=... */
  const intentIdOf = (order: Order) => order.intentId ?? order.checkoutUrl?.match(/\/(pi_[A-Za-z0-9]+)/)?.[1];

  /** Webhooks may not reach us (local dev): re-read a pending order's intent from Mayarin. */
  const sync = async (order: Order): Promise<Order> => {
    const intentId = intentIdOf(order);
    if (order.status !== "PENDING" || order.mock || !intentId) return order;
    const result = await tryAsync(() => gateway.intentStatus(intentId, order.id).then((s) => s ?? false));
    return R.match(
      result,
      async (found) =>
        found && found.status
          ? ((await store.update(order.id, { status: found.status, intentId })) ?? order)
          : order,
      async (err) => {
        console.error("intent status check failed", describeError(err));
        return order;
      },
    );
  };

  const withOrder = async (params: Record<string, string | undefined>, fn: (order: Order) => Promise<Response>) =>
    O.match(await store.get(id(params)), fn, async () => fail("not found", 404));

  /** POST /api/checkout — `{ mode, ...fields }`. Creates the order; hosted mode also returns the checkout URL. */
  const checkout: Handler = async ({ request }) => {
    const body = await readJson(request);
    const mode: CheckoutMode = (body as { mode?: unknown } | undefined)?.mode === "hosted" ? "hosted" : "headless";
    if (mode === "headless" && gateway.isMock) return fail(t.headlessNeedsKey, 503);

    const draft = await buildDraft(body);
    if (R.isError(draft)) return fail(draft._0, 400);
    const order = await store.put(createOrder(draft._0, { prefix: orderPrefix, currency, mock: gateway.isMock }));
    if (mode === "headless") return json({ orderId: order.id, mock: order.mock }); // payment is created once a rail is picked

    const hosted = await tryAsync(() => gateway.hostedCheckout(order));
    return R.match(
      hosted,
      async ({ url }) => {
        await store.update(order.id, { checkoutUrl: url });
        return json({ orderId: order.id, url, mock: order.mock });
      },
      async (err) => {
        console.error("checkout failed", describeError(err));
        await store.update(order.id, { status: "FAILED" });
        return fail(t.createFailed, 502);
      },
    );
  };

  /** GET /api/orders/:id — public order view, synced with Mayarin. */
  const orderStatus: Handler = ({ params }) =>
    withOrder(params, async (order) => json(toPublicOrder(await sync(order))));

  /** GET /api/pay/:id — rail picker until a rail is chosen, then the deposit. */
  const payState: Handler = ({ params }) =>
    withOrder(params, async (order) => {
      const summary = { orderId: order.id, title: order.title, total: order.total, currency: order.currency, retryHref: order.retryHref };
      const result = await tryAsync(async () => {
        if (!order.intentId) return { ...summary, status: "SELECT" as const, rails: await gateway.railOptions() };
        const view = await gateway.headlessView(order.intentId, order.id);
        if (!view) return false;
        await sync(order);
        return { ...summary, ...view };
      });
      return R.match(
        result,
        (state) => (state ? json(state) : fail("not found", 404)),
        (err) => {
          console.error("headless status failed", describeError(err));
          return fail(t.statusFailed, 502);
        },
      );
    });

  /** POST /api/pay/:id — payer picked chain + asset: create and confirm the payment on that rail. */
  const payStart: Handler = ({ params, request }) =>
    withOrder(params, async (order) => {
      if (order.intentId) return json({ ok: true }); // double tap
      if (order.status !== "PENDING") return fail(t.orderClosed, 409);
      const body = (await readJson(request)) as { chain?: unknown; asset?: unknown } | undefined;
      const rail = await tryAsync(() => gateway.findRail(body?.chain, body?.asset).then((r) => r ?? false));
      if (R.isError(rail)) {
        console.error("rails failed", describeError(rail._0));
        return fail(t.railsFailed, 502);
      }
      const picked = rail._0;
      if (picked === false) return fail(t.railUnavailable, 400);

      const attempt = order.attempts + 1;
      const created = await tryAsync(() => gateway.createHeadless(order, picked, attempt));
      // A failed attempt may leave a FAILED intent behind; a retry on the same key would return it, so move on.
      await store.update(order.id, { attempts: attempt, ...(R.isOk(created) ? { intentId: created._0 } : {}) });
      return R.match(
        created,
        () => json({ ok: true }),
        (err) => {
          console.error("headless payment failed", describeError(err));
          return fail(t.createFailed, 502);
        },
      );
    });

  /** DELETE /api/pay/:id — void the unpaid intent and go back to the picker. */
  const payCancel: Handler = ({ params }) =>
    withOrder(params, async (order) => {
      if (!order.intentId) return fail("not found", 404);
      const intentId = order.intentId;
      const cancelled = await tryAsync(() => gateway.cancel(intentId));
      if (R.isOk(cancelled)) {
        await store.update(order.id, { intentId: undefined });
        return json({ ok: true });
      }
      return match(apiStatus(cancelled._0))
        .with(409, () => fail(t.paymentUnderway, 409))
        .otherwise(() => {
          console.error("headless cancel failed", describeError(cancelled._0));
          return fail(t.cancelFailed, 502);
        });
    });

  /** PUT /api/pay/:id — testnet only: simulate the deposit so the flow reaches COMPLETED without a wallet. */
  const paySimulate: Handler = ({ params }) =>
    withOrder(params, async (order) => {
      if (!order.intentId) return fail("not found", 404);
      const intentId = order.intentId;
      return R.match(
        await tryAsync(() => gateway.simulate(intentId)),
        () => json({ ok: true }),
        (err) => {
          console.error("simulate deposit failed", describeError(err));
          return fail(t.simulateFailed, 502);
        },
      );
    });

  /** POST /api/webhooks/mayarin — signal only; the intent is re-read as the source of truth. */
  const webhook: Handler = async ({ request }) => {
    if (!env.webhookSecret) {
      console.error("webhook received but <PREFIX>_MAYARIN_WEBHOOK_SECRET is not set");
      return fail("webhook not configured", 503);
    }
    const raw = await request.text();
    const event = await tryAsync(() => gateway.verifyWebhook(raw, request.headers.get("webhook-signature") ?? ""));
    if (R.isError(event))
      return match(event._0)
        .with(P.instanceOf(MayarinWebhookError), (e) => new Response(e.message, { status: 401 }))
        .otherwise((e) => {
          throw e;
        });

    const intentId = event._0.data.paymentIntentId;
    const result = await gateway.intentStatus(intentId);
    if (result?.orderId && result.status) {
      const order = await store.get(result.orderId);
      // A cancelled attempt (rail changed) must not touch the order's current intent.
      const stale = order?.intentId !== undefined && order.intentId !== intentId;
      if (order && !stale && order.status === "PENDING")
        await store.update(order.id, { status: result.status, intentId });
    }
    return new Response("ok");
  };

  /** POST /api/mock-pay/:id — demo mode (no secret key) only. */
  const mockPay: Handler = async ({ params }) => {
    if (!gateway.isMock) return new Response("disabled", { status: 404 });
    return withOrder(params, async (order) => {
      if (order.status === "PENDING") await store.update(order.id, { status: "PAID" });
      return redirect(`/order/${order.id}`);
    });
  };

  return {
    gateway,
    store,
    orderPrefix,
    currency,
    isMock: gateway.isMock,
    isTestnet: gateway.isTestnet,
    /** For pages: the order, synced with Mayarin. */
    getOrder: async (orderId: string): Promise<Option<Order>> =>
      O.match(await store.get(orderId), (order) => sync(order).then(O.Some), async () => O.None),
    routes: {
      checkout: { POST: checkout },
      order: { GET: orderStatus },
      pay: { GET: payState, POST: payStart, DELETE: payCancel, PUT: paySimulate },
      webhook: { POST: webhook },
      mockPay: { POST: mockPay },
    },
  };
}

export type CommerceKit = ReturnType<typeof createCommerceKit>;
