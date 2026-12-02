import { A, D, pipe } from "./fp";
import { roundMoney, type Currency } from "./money";

export type OrderStatus = "PENDING" | "PAID" | "COMPLETED" | "FAILED" | "EXPIRED";

export interface OrderLine {
  sku: string;
  name: string;
  /** Major units of the order currency (IDR: whole rupiah, SGD: 24.9). */
  unitPrice: number;
  quantity: number;
  /** Absolute public URL, shown on the hosted checkout. */
  image?: string;
}

/** What an app's validator produces from a request body: everything but bookkeeping. */
export interface OrderDraft {
  /** One-line summary shown on order / payment screens. */
  title: string;
  lines: OrderLine[];
  /** Buyer-supplied fields (game account, shipping, donor name, message...). Sent to Mayarin as metadata. */
  customer: Record<string, string>;
  /** Where "pay again" sends the buyer. */
  retryHref: string;
}

export interface Order extends OrderDraft {
  id: string;
  currency: Currency;
  total: number;
  status: OrderStatus;
  intentId?: string;
  /** Headless payment attempts so far; part of the idempotency key. */
  attempts: number;
  checkoutUrl?: string;
  mock: boolean;
  createdAt: string;
  updatedAt: string;
}

/** What the browser may see: no customer data, no intent internals. */
export type PublicOrder = Pick<Order, "id" | "title" | "lines" | "currency" | "total" | "status" | "createdAt" | "checkoutUrl" | "mock" | "retryHref">;

export const lineTotal = (line: OrderLine) => line.unitPrice * line.quantity;

export const orderTotal = (lines: readonly OrderLine[]) =>
  roundMoney(pipe(lines, A.map(lineTotal), A.reduce(0, (sum, n) => sum + n)));

/** Prefix + 10 hex chars. Web Crypto, so this module stays isomorphic (browser bundles import `rupiah`). */
export const newOrderId = (prefix: string) =>
  prefix +
  pipe(
    Array.from(globalThis.crypto.getRandomValues(new Uint8Array(5))),
    A.map((b) => b.toString(16).padStart(2, "0")),
    A.join(""),
  ).toUpperCase();

export const createOrder = (draft: OrderDraft, opts: { prefix: string; currency: Currency; mock: boolean; now?: Date }): Order => {
  const now = (opts.now ?? new Date()).toISOString();
  return {
    ...draft,
    id: newOrderId(opts.prefix),
    currency: opts.currency,
    total: orderTotal(draft.lines),
    status: "PENDING",
    attempts: 0,
    mock: opts.mock,
    createdAt: now,
    updatedAt: now,
  };
};

export const toPublicOrder = (order: Order): PublicOrder =>
  pipe(order, D.selectKeys(["id", "title", "lines", "currency", "total", "status", "createdAt", "checkoutUrl", "mock", "retryHref"])) as PublicOrder;

export const isFinal = (status: OrderStatus) => status !== "PENDING";
