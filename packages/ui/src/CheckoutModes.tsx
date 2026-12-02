import type { CheckoutMode } from "@repo/mayarin/client";

export const CHECKOUT_MODES: { id: CheckoutMode; title: string; desc: string }[] = [
  { id: "headless", title: "Headless", desc: "UI bayar sendiri: pilih jaringan, QR, alamat deposit" },
  { id: "modal", title: "Modal", desc: "Checkout Mayarin dalam iframe di atas halaman ini" },
  { id: "tab", title: "Tab Mayarin Pay", desc: "Checkout Mayarin di tab baru" },
];
import { selectableCls } from "./primitives";

export function CheckoutModes({ value, onChange }: { value: CheckoutMode; onChange: (mode: CheckoutMode) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {CHECKOUT_MODES.map((m) => (
        <button key={m.id} type="button" onClick={() => onChange(m.id)} className={selectableCls(m.id === value)}>
          <div className="text-sm font-semibold">{m.title}</div>
          <div className="mt-1 text-xs text-white/60">{m.desc}</div>
        </button>
      ))}
    </div>
  );
}
