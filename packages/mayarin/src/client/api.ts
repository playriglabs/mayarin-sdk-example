import type { Currency, PublicOrder } from "@repo/core";
import type { HeadlessView, RailOption } from "../gateway";

/** Body of GET /api/pay/:id. */
export type PayState = { orderId: string; title: string; total: number; currency: Currency; retryHref: string } & (
  | { status: "SELECT"; rails: RailOption[] }
  | HeadlessView
);

export type { PublicOrder };

/** fetch + JSON, throwing the API's `error` message on a non-2xx. */
export async function request<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(url, {
    ...rest,
    ...(json !== undefined ? { body: JSON.stringify(json), headers: { "content-type": "application/json" } } : {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

export const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));
