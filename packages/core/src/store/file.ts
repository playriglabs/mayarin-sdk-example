import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { A, O, pipe } from "../fp";
import type { Order } from "../order";
import { applyPatch, type OrderStore } from "./types";

/**
 * JSON file store for local dev and long-running Node servers (needs a writable disk,
 * so not for serverless). Writes are serialized and atomic (write temp, then rename).
 */
export function fileStore(file: string): OrderStore {
  let queue: Promise<unknown> = Promise.resolve();

  const readAll = (): Promise<Order[]> =>
    readFile(file, "utf8")
      .then((text) => JSON.parse(text) as Order[])
      .catch(() => []);

  const mutate = <T>(fn: (orders: Order[]) => [Order[], T]): Promise<T> => {
    const run = queue.then(async () => {
      const [next, result] = fn(await readAll());
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file + ".tmp", JSON.stringify(next, null, 2));
      await rename(file + ".tmp", file);
      return result;
    });
    queue = run.catch(() => undefined);
    return run;
  };

  return {
    kind: "file",
    get: async (id) => pipe(await readAll(), A.find((o) => o.id === id)),
    put: (order) => mutate((orders) => [[order, ...orders], order]),
    update: (id, patch) =>
      mutate((orders) => {
        const found = pipe(orders, A.find((o) => o.id === id), O.map((o) => applyPatch(o, patch)));
        const next = O.match(
          found,
          (updated) => A.map(orders, (o) => (o.id === id ? updated : o)),
          () => orders,
        );
        return [next as Order[], found];
      }),
  };
}
