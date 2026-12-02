import { join } from "node:path";
import { match } from "../fp";
import { blobStore, hasBlobsContext } from "./blobs";
import { fileStore } from "./file";
import type { OrderStore } from "./types";

export type { OrderStore } from "./types";
export { fileStore } from "./file";
export { blobStore } from "./blobs";

export type StoreKind = "file" | "blobs" | "auto";

/**
 * Pick the order store. `auto` (default): Netlify Blobs on Netlify, a JSON file otherwise.
 * Resolved per call so the same build runs locally and on Netlify.
 */
export function createOrderStore(opts: { name: string; kind?: StoreKind; dir?: string }): OrderStore {
  const file = () => fileStore(join(opts.dir ?? join(process.cwd(), ".data"), `${opts.name}-orders.json`));
  const blobs = () => blobStore(`${opts.name}-orders`);
  const pick = (): OrderStore =>
    match(opts.kind ?? "auto")
      .with("file", file)
      .with("blobs", blobs)
      .with("auto", () => (hasBlobsContext() ? blobs() : file()))
      .exhaustive();

  // The file store keeps a write queue, so keep one instance per backend.
  let cached: OrderStore | undefined;
  const resolve = () => {
    const next = pick();
    if (cached?.kind !== next.kind) cached = next;
    return cached;
  };
  return {
    get kind() {
      return resolve().kind;
    },
    get: (id) => resolve().get(id),
    put: (order) => resolve().put(order),
    update: (id, patch) => resolve().update(id, patch),
  };
}
