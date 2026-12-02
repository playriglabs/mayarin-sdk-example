import type { Option } from "../fp";
import type { Order } from "../order";

/** Persistence for orders. Every app gets one; pick the backend with `createOrderStore`. */
export interface OrderStore {
  readonly kind: "file" | "blobs";
  get(id: string): Promise<Option<Order>>;
  put(order: Order): Promise<Order>;
  /** Apply `patch` to an existing order. `None` when the order does not exist. */
  update(id: string, patch: Partial<Order>): Promise<Option<Order>>;
}

/** Bookkeeping applied on every update. */
export const applyPatch = (order: Order, patch: Partial<Order>, now = new Date()): Order => ({
  ...order,
  ...patch,
  id: order.id,
  updatedAt: now.toISOString(),
});
