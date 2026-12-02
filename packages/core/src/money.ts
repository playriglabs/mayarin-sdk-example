import { match } from "./fp";

/** Billing currencies the apps price in. Amounts are major units (24.9 = SGD 24.90). */
export type Currency = "IDR" | "SGD";

/** Round to cents; float sums like 0.1 + 0.2 must not leak into an order total. */
export const roundMoney = (n: number) => Math.round(n * 100) / 100;

export const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");

export const formatMoney = (n: number, currency: Currency) =>
  match(currency)
    .with("IDR", () => rupiah(n))
    .with("SGD", () => "S$" + n.toLocaleString("en-SG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
    .exhaustive();

/** Short form for progress bars and tiles: Rp 1,2 jt / Rp 350 rb. */
export const rupiahShort = (n: number) =>
  match(n)
    .when((v) => v >= 1_000_000_000, (v) => `Rp ${(v / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`)
    .when((v) => v >= 1_000_000, (v) => `Rp ${(v / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`)
    .when((v) => v >= 1_000, (v) => `Rp ${Math.round(v / 1_000)} rb`)
    .otherwise(rupiah);
