import { formatMoney } from "@repo/core";
import { CURRENCY } from "@/lib/catalog";

/** S$24.90 */
export const sgd = (n: number) => formatMoney(n, CURRENCY);
