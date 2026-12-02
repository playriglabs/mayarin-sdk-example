import { getStore } from "@netlify/blobs";
import { O, pipe } from "../fp";
import type { Order } from "../order";
import { applyPatch, type OrderStore } from "./types";

/**
 * Netlify Blobs store: one JSON blob per order, strong consistency so a read right
 * after a write (webhook, then status poll) sees it. Works inside Netlify Functions
 * and `netlify dev` with no credentials.
 */
export function blobStore(name: string): OrderStore {
  // Resolved lazily: the Blobs context only exists while a request is being served.
  const store = () => getStore({ name, consistency: "strong" });

  const get = async (id: string) => O.fromNullable((await store().get(id, { type: "json" })) as Order | null);

  return {
    kind: "blobs",
    get,
    put: async (order) => {
      await store().setJSON(order.id, order);
      return order;
    },
    update: async (id, patch) => {
      const updated = pipe(await get(id), O.map((order) => applyPatch(order, patch)));
      if (updated) await store().setJSON(id, updated);
      return updated;
    },
  };
}

/** True inside a Netlify Function (or `netlify dev`), where Blobs needs no configuration. */
export const hasBlobsContext = () =>
  Boolean(process.env.NETLIFY_BLOBS_CONTEXT || (globalThis as { netlifyBlobsContext?: unknown }).netlifyBlobsContext);
