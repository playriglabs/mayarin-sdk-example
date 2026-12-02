import { A, O, pipe } from "@repo/core/fp";
import { roundMoney } from "@repo/core";
import { DELIVERY_PER_STORE, getProduct, MAX_QTY, type Product } from "@/lib/catalog";

/** What the bag stores: ids and quantities only. The server prices the order. */
export interface CartItem {
  slug: string;
  size: string;
  qty: number;
}

export interface CartLine extends CartItem {
  product: Product;
  total: number;
}

const KEY = "babymoy-bag";
const same = (a: Pick<CartItem, "slug" | "size">, b: Pick<CartItem, "slug" | "size">) => a.slug === b.slug && a.size === b.size;
const clamp = (qty: number) => Math.min(MAX_QTY, Math.max(0, qty));

/** Bag state, browser only (persisted to localStorage). Mutated only from event handlers. */
class Cart {
  items = $state<CartItem[]>([]);
  open = $state(false);

  lines = $derived<CartLine[]>(
    pipe(
      this.items,
      A.filterMap((item) => pipe(getProduct(item.slug), O.map((product) => ({ ...item, product, total: roundMoney(product.price * item.qty) })))),
    ) as CartLine[],
  );
  count = $derived(A.reduce(this.items, 0, (n, i) => n + i.qty));
  subtotal = $derived(roundMoney(A.reduce(this.lines, 0, (n, l) => n + l.total)));
  stores = $derived(pipe(this.lines, A.map((l) => l.product.store), A.uniq).length);
  delivery = $derived(roundMoney(this.stores * DELIVERY_PER_STORE));
  total = $derived(roundMoney(this.subtotal + this.delivery));

  load() {
    try {
      this.items = JSON.parse(localStorage.getItem(KEY) ?? "[]") as CartItem[];
    } catch {
      this.items = [];
    }
    window.addEventListener("storage", (e) => e.key === KEY && this.load());
  }

  #save(items: CartItem[]) {
    this.items = items;
    localStorage.setItem(KEY, JSON.stringify(items));
  }

  add(item: CartItem) {
    this.#save(
      A.some(this.items, (i) => same(i, item))
        ? (A.map(this.items, (i) => (same(i, item) ? { ...i, qty: clamp(i.qty + item.qty) } : i)) as CartItem[])
        : [...this.items, { ...item, qty: clamp(item.qty) }],
    );
    this.open = true;
  }

  setQty(item: Pick<CartItem, "slug" | "size">, qty: number) {
    this.#save(
      pipe(
        this.items,
        A.map((i) => (same(i, item) ? { ...i, qty: clamp(qty) } : i)),
        A.filter((i) => i.qty > 0),
      ) as CartItem[],
    );
  }

  remove(item: Pick<CartItem, "slug" | "size">) {
    this.#save(A.reject(this.items, (i) => same(i, item)) as CartItem[]);
  }

  clear() {
    this.#save([]);
  }
}

export const cart = new Cart();
