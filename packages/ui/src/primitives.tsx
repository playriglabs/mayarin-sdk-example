import type { ReactNode } from "react";

export const inputCls =
  "w-full h-11 rounded-xl bg-surface border border-line px-3 text-sm outline-none focus:border-brand";

export const buttonCls =
  "w-full h-12 rounded-full bg-brand text-bg font-bold disabled:opacity-40 hover:bg-brand-dim transition";

export const selectableCls = (active: boolean) =>
  `text-left rounded-xl border p-3 transition ${
    active ? "border-brand bg-brand/15" : "border-line bg-surface hover:border-brand/60"
  }`;

export function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-card border border-line overflow-hidden">
      <div className="flex items-center bg-black/30">
        <span className="w-12 h-11 grid place-items-center bg-brand text-bg font-bold">{n}</span>
        <h2 className="px-4 font-semibold">{title}</h2>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

export const Banner = ({ tone, children }: { tone: string; children: ReactNode }) => (
  <div className={`text-center font-bold ${tone}`}>{children}</div>
);

export const Pick = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <div className="text-sm mb-2 text-white/70">{title}</div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);

export const Chip = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-3 h-10 rounded-xl border text-sm font-semibold transition inline-flex items-center gap-2 ${
      active ? "border-brand bg-brand/15 text-brand" : "border-line bg-surface hover:border-brand/60"
    }`}
  >
    {children}
  </button>
);

export function CopyRow({
  label,
  value,
  mono,
  onCopy,
  copied,
}: {
  label: string;
  value: string;
  mono?: boolean;
  onCopy: () => void;
  copied: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-surface border border-line px-3 py-2">
      <div className="min-w-0 flex-1">
        <div className="text-xs text-white/50">{label}</div>
        <div className={`truncate text-sm ${mono ? "font-mono" : "font-semibold"}`}>{value}</div>
      </div>
      <button type="button" onClick={onCopy} className="text-xs text-brand font-semibold">
        {copied ? "Tersalin" : "Salin"}
      </button>
    </div>
  );
}

/** Token / network logo, or a letter badge when none is known. */
export const TokenIcon = ({ src, name }: { src?: string | null; name: string }) =>
  src ? (
    <img src={src} alt="" width="20" height="20" className="size-5 rounded-full object-contain" />
  ) : (
    <span className="size-5 rounded-full bg-white/15 grid place-items-center text-[10px]">{name[0]}</span>
  );

/** Order summary card body used before payment. */
export const Summary = ({ rows, total }: { rows: { label: string; value: string }[]; total: string }) => (
  <div className="space-y-2 text-sm">
    {rows.map((r) => (
      <div key={r.label} className="flex justify-between gap-3 text-white/70">
        <span className="truncate">{r.label}</span>
        <span className="shrink-0">{r.value}</span>
      </div>
    ))}
    <div className="flex justify-between border-t border-line pt-2">
      <span>Total</span>
      <span className="text-brand font-bold">{total}</span>
    </div>
  </div>
);
