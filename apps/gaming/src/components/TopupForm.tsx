import { useState } from "react";
import { rupiah } from "@repo/core";
import { A, D, match, pipe } from "@repo/core/fp";
import {
  CheckoutModes,
  Step,
  Summary,
  buttonCls,
  inputCls,
  selectableCls,
  startCheckout,
  useAction,
  type CheckoutMode,
} from "@repo/ui";
import type { Game, GameField } from "@/lib/types";

/** Strip what a field can never contain while typing. */
const sanitize = (field: GameField, value: string) =>
  match(field)
    .with({ type: "select" }, () => value)
    .with({ format: "username" }, () => value.replace(/[^A-Za-z0-9_]/g, ""))
    .otherwise(() => value.replace(/\D/g, ""));

export default function TopupForm({ game }: { game: Game }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [productId, setProductId] = useState<string>();
  const [mode, setMode] = useState<CheckoutMode>("modal");
  const { busy, error, run } = useAction();

  const product = pipe(game.products, A.find((p) => p.id === productId));
  const filled = A.every(game.fields, (f) => Boolean(values[f.key]?.trim()));
  const set = (field: GameField, value: string) => setValues(D.set(values, field.key, sanitize(field, value)));

  const submit = () =>
    run(async () => {
      if (!product || !filled) throw new Error("Lengkapi data akun dan pilih nominal");
      await startCheckout(mode, { gameSlug: game.slug, productId: product.id, ...values });
    });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px] items-start">
      <div className="space-y-6">
        <Step n={1} title="Masukkan Data Akun">
          <div className="grid gap-4 sm:grid-cols-2">
            {game.fields.map((f) => (
              <label key={f.key} className="text-sm">
                <span className="block mb-1.5">{f.label}</span>
                {f.type === "select" ? (
                  <select
                    className={`${inputCls} scheme-dark`}
                    value={values[f.key] ?? ""}
                    onChange={(e) => set(f, e.target.value)}
                  >
                    <option value="" disabled>
                      {f.placeholder}
                    </option>
                    {f.options?.map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : (
                  <input
                    className={inputCls}
                    inputMode={f.format === "username" ? "text" : "numeric"}
                    placeholder={f.placeholder}
                    value={values[f.key] ?? ""}
                    onChange={(e) => set(f, e.target.value)}
                  />
                )}
              </label>
            ))}
          </div>
        </Step>

        <Step n={2} title="Pilih Nominal">
          <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
            {game.products.map((p) => (
              <button key={p.id} type="button" onClick={() => setProductId(p.id)} className={selectableCls(p.id === productId)}>
                <div className="flex items-center gap-3">
                  <img src={p.image} alt="" width="36" height="36" className="size-9 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold uppercase leading-snug">{p.name}</div>
                    <div className="mt-1 text-brand font-bold">{rupiah(p.price)}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </Step>

        <Step n={3} title="Metode Checkout">
          <CheckoutModes value={mode} onChange={setMode} />
        </Step>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24">
        <div className="rounded-2xl border border-dashed border-line bg-card p-5 min-h-28">
          {product ? (
            <Summary rows={[{ label: product.name, value: rupiah(product.price) }]} total={rupiah(product.price)} />
          ) : (
            <p className="text-center text-white/40 text-sm pt-6">Belum ada item produk yang dipilih.</p>
          )}
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button type="button" onClick={submit} disabled={busy || !product || !filled} className={buttonCls}>
          {busy ? "Memproses..." : "Pesan Sekarang!"}
        </button>
        <p className="text-xs text-white/40 text-center">Pembayaran crypto diproses oleh Mayarin.</p>
      </aside>
    </div>
  );
}
