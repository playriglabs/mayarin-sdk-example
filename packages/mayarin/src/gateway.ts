import {
  chainLabel,
  constructWebhook,
  createMayarin,
  groupRailsByChain,
  type ChainId,
  type MayarinClient,
  type OnChainAssetCode,
  type PaymentWebhookEvent,
  type Rail,
} from "@mayarin/sdk";
import { A, D, O, pipe, match, type Option } from "@repo/core/fp";
import type { Order, OrderStatus } from "@repo/core";
import { isTestnetUrl, publicImageUrl, type MayarinEnv } from "./config";

export interface RailOption {
  chain: ChainId;
  label: string;
  iconUrl: string | null;
  assets: { code: OnChainAssetCode; iconUrl: string | null }[];
}

export interface DepositView {
  address: string;
  chain: string;
  chainLabel: string;
  chainIconUrl: string | null;
  asset: string;
  assetIconUrl: string | null;
  /** Machine-readable amounts (`formatted`), not the localized `display`. */
  amount: string;
  received: string;
  uri: string | null;
}

export interface HeadlessView {
  status: "CREATED" | "CONFIRMED" | "PROCESSING" | "COMPLETED" | "FAILED" | "EXPIRED";
  expiresAt: string;
  canSimulate: boolean;
  deposit: DepositView | null;
}

const RAILS_TTL_MS = 5 * 60_000;
const METADATA_MAX = 200;

/** Final intent states, mapped onto our order status. Non-final states map to nothing. */
const toOrderStatus = (status: HeadlessView["status"]): OrderStatus | undefined =>
  match(status)
    .with("COMPLETED", () => "PAID" as const)
    .with("FAILED", () => "FAILED" as const)
    .with("EXPIRED", () => "EXPIRED" as const)
    .with("CREATED", "CONFIRMED", "PROCESSING", () => undefined)
    .exhaustive();

/** All Mayarin calls the apps make, bound to one environment. */
export function createGateway(env: MayarinEnv) {
  const isMock = !env.secretKey;
  const isTestnet = isTestnetUrl(env.apiUrl);
  const merchant = env.merchant;

  let client: MayarinClient | undefined;
  // Retries only `retryable` failures (dropped connection, 5xx); every write carries an idempotency key.
  const sdk = () => (client ??= createMayarin({ baseUrl: env.apiUrl, secretKey: env.secretKey!, retries: 2, timeoutMs: 15_000 }));

  /** Major units to the wire format: IDR and SGD both carry 2 decimals. */
  const money = (amount: number, currency: Order["currency"]) => ({ amount: amount.toFixed(2), asset: currency });

  /** String map echoed back in intents and webhooks. Buyer text is cut short. */
  const metadata = (order: Order): Record<string, string> =>
    pipe(
      D.toPairs({ orderId: order.id, title: order.title, ...order.customer }),
      A.filter(([, value]) => value !== ""),
      A.map(([key, value]) => [key, value.slice(0, METADATA_MAX)] as const),
      D.fromPairs,
    );

  /** Hosted checkout (modal / new tab): one intent from the order's lines. */
  const hostedCheckout = async (order: Order): Promise<{ url: string }> => {
    if (isMock) return { url: `/mock-pay/${order.id}` };
    const checkout = await sdk().commerce.carts.checkout(
      {
        merchant,
        currency: order.currency,
        lines: order.lines.map((line) => ({
          name: line.name,
          unitPrice: money(line.unitPrice, order.currency),
          quantity: line.quantity,
          imageUrl: publicImageUrl(line.image, env.siteUrl),
        })),
        merchantReference: order.id,
        metadata: metadata(order),
      },
      { idempotencyKey: order.id },
    );
    return { url: checkout.url };
  };

  let railsCache: { at: number; rails: readonly Rail[] } | undefined;
  /** Every (chain, asset) the merchant can be paid on; what `createIntent` validates against. */
  const rails = async (): Promise<readonly Rail[]> => {
    if (railsCache && Date.now() - railsCache.at < RAILS_TTL_MS) return railsCache.rails;
    const { rails } = await sdk().commerce.rails();
    railsCache = { at: Date.now(), rails };
    return rails;
  };

  /** Rails grouped for a "pick a network, then an asset" picker. */
  const railOptions = async (): Promise<RailOption[]> =>
    [...groupRailsByChain(await rails())].map(([chain, list]) => ({
      chain,
      label: chainLabel(chain),
      iconUrl: list[0]?.chainIconUrl ?? null,
      assets: list.map((r) => ({ code: r.asset, iconUrl: r.assetIconUrl })),
    }));

  const findRail = async (chain: unknown, asset: unknown): Promise<Option<Rail>> =>
    pipe(await rails(), A.find((r) => r.chain === chain && r.asset === asset));

  /**
   * Headless checkout: create + confirm a deposit-match intent; confirming locks the price
   * and allocates a deposit address. Key per (order, rail, attempt): a double tap reuses
   * the intent, a new attempt after `cancel` gets a fresh one.
   */
  const createHeadless = async (order: Order, rail: Pick<Rail, "chain" | "asset">, attempt: number) => {
    const { payment } = sdk();
    const key = `${order.id}:${rail.chain}:${rail.asset}:${attempt}`;
    const intent = await payment.createIntent(
      {
        merchant,
        amount: money(order.total, order.currency),
        payment: { chain: rail.chain, asset: rail.asset },
        executionPath: "deposit-match",
        merchantReference: order.id,
        metadata: metadata(order),
      },
      { idempotencyKey: key },
    );
    await payment.confirmIntent(intent.id, { idempotencyKey: `${key}:confirm` });
    return intent.id;
  };

  /** Void an unpaid intent (409 when a payment is already under way). */
  const cancel = (intentId: string) => sdk().payment.cancelIntent(intentId);

  /** Testnet only: Mayarin sends the amount to the deposit address. */
  const simulate = async (intentId: string) => {
    if (!isTestnet) throw new Error("simulateDeposit is testnet only");
    await sdk().payment.simulateDeposit(intentId);
    return true;
  };

  /** Read an intent, refusing one that is not ours or not this order's. */
  const readOwned = async (intentId: string, expectedOrderId?: string) => {
    const payment = await sdk().payment.get(intentId);
    const { paymentIntent } = payment;
    const ours =
      paymentIntent.merchant.id === merchant.id &&
      (expectedOrderId === undefined || paymentIntent.merchantReference === expectedOrderId);
    return ours ? payment : undefined;
  };

  /** Client-safe view of a headless payment. Never exposes checkoutUrl / payerToken / failure internals. */
  const headlessView = async (intentId: string, orderId: string): Promise<Option<HeadlessView>> => {
    const payment = await readOwned(intentId, orderId);
    if (!payment) return O.None;
    const { paymentIntent, deposit } = payment;
    // Raw failure reasons can carry provider internals: log them, never send them to the payer.
    if (paymentIntent.status === "FAILED") console.warn("payment failed", intentId, paymentIntent.failureReason);
    const rail = deposit ? await findRail(deposit.chain, deposit.asset) : undefined;
    return O.Some({
      status: paymentIntent.status,
      expiresAt: paymentIntent.expiresAt,
      canSimulate: isTestnet,
      deposit: deposit && {
        address: deposit.address,
        chain: deposit.chain,
        chainLabel: chainLabel(deposit.chain),
        chainIconUrl: rail?.chainIconUrl ?? null,
        asset: deposit.asset,
        assetIconUrl: rail?.assetIconUrl ?? null,
        amount: deposit.amount.formatted,
        received: deposit.received.formatted,
        uri: deposit.uri,
      },
    });
  };

  /** Source of truth: re-read the intent and map it to an order status (undefined while in flight). */
  const intentStatus = async (intentId: string, expectedOrderId?: string) =>
    pipe(
      O.fromNullable(await readOwned(intentId, expectedOrderId)),
      O.map(({ paymentIntent }) => ({
        orderId: paymentIntent.merchantReference ?? undefined,
        status: toOrderStatus(paymentIntent.status),
      })),
    );

  /** Verify + parse a payment webhook. Throws `MayarinWebhookError` on a bad signature. */
  const verifyWebhook = (payload: string, signature: string): Promise<PaymentWebhookEvent> =>
    constructWebhook({ payload, signature, secret: env.webhookSecret ?? "" });

  return {
    isMock,
    isTestnet,
    hostedCheckout,
    railOptions,
    findRail,
    createHeadless,
    cancel,
    simulate,
    headlessView,
    intentStatus,
    verifyWebhook,
  };
}

export type Gateway = ReturnType<typeof createGateway>;
