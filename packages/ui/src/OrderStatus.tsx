import { useEffect, useState } from "react";
import { openCheckout } from "@mayarin/sdk/embed";
import { formatMoney, type OrderStatus as Status } from "@repo/core";
import { match } from "@repo/core/fp";
import { request, type PublicOrder } from "@repo/mayarin/client";
import { buttonCls } from "./primitives";

const label = (status: Status): [string, string] =>
  match(status)
    .with("PENDING", () => ["Menunggu Pembayaran", "text-gold"] as [string, string])
    .with("PAID", () => ["Pembayaran Diterima, Diproses", "text-brand"] as [string, string])
    .with("COMPLETED", () => ["Selesai", "text-brand"] as [string, string])
    .with("FAILED", () => ["Gagal", "text-red-400"] as [string, string])
    .with("EXPIRED", () => ["Kedaluwarsa", "text-red-400"] as [string, string])
    .exhaustive();

/** Order receipt that polls until the webhook (or a re-read) settles the payment. */
export default function OrderStatus({ initial }: { initial: PublicOrder }) {
  const [order, setOrder] = useState(initial);

  const refresh = () =>
    request<PublicOrder>(`/api/orders/${order.id}`)
      .then(setOrder)
      .catch(() => undefined);

  useEffect(() => {
    if (order.status !== "PENDING") return;
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
  }, [order.id, order.status]);

  function pay() {
    if (!order.checkoutUrl) return;
    if (order.mock) {
      window.location.href = order.checkoutUrl;
      return;
    }
    openCheckout(new URL(order.checkoutUrl, window.location.href).href, {
      onSuccess: refresh,
      onFailed: refresh,
      onClose: refresh,
    });
  }

  const [text, color] = label(order.status);
  return (
    <div className="rounded-2xl bg-card border border-line p-6 max-w-lg mx-auto space-y-3">
      <div className="text-sm text-white/60">
        Order <span className="font-mono">{order.id}</span>
      </div>
      <div className={`text-xl font-extrabold ${color}`}>{text}</div>
      <div className="text-sm">{order.title}</div>
      {order.lines.length > 1 && (
        <ul className="text-sm text-white/70 space-y-1">
          {order.lines.map((l) => (
            <li key={l.sku} className="flex justify-between gap-3">
              <span className="truncate">
                {l.quantity}× {l.name}
              </span>
              <span>{formatMoney(l.unitPrice * l.quantity, order.currency)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="text-brand font-bold">{formatMoney(order.total, order.currency)}</div>
      <div className="text-xs text-white/40">{new Date(order.createdAt).toLocaleString("id-ID")}</div>
      {order.status === "PENDING" &&
        (order.checkoutUrl ? (
          <button type="button" onClick={pay} className={buttonCls}>
            Bayar Sekarang
          </button>
        ) : (
          <a href={`/pay/${order.id}`} className={`block text-center leading-12 ${buttonCls}`}>
            Lanjut Bayar
          </a>
        ))}
    </div>
  );
}
