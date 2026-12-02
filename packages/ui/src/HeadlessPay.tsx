import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type { ChainId, OnChainAssetCode } from "@mayarin/sdk";
import { formatMoney } from "@repo/core";
import { A, match, P, pipe } from "@repo/core/fp";
import { messageOf, request, type PayState } from "@repo/mayarin/client";
import { useCountdown, useCopy } from "./hooks";
import { Banner, buttonCls, Chip, CopyRow, Pick, TokenIcon } from "./primitives";

/** States where polling stops: the payer must act, or the payment is over. */
const settled = (status: PayState["status"]) => ["SELECT", "COMPLETED", "FAILED", "EXPIRED"].includes(status);

/**
 * Headless payer UI: pick chain + asset, then QR / address / amount for a deposit-match
 * intent. Polls our backend, which reads Mayarin; the webhook settles the order server-side.
 */
export default function HeadlessPay({ orderId }: { orderId: string }) {
  const [state, setState] = useState<PayState>();
  const [error, setError] = useState<string>();
  const [qr, setQr] = useState<string>();
  const [chain, setChain] = useState<ChainId>();
  const [asset, setAsset] = useState<OnChainAssetCode>();
  const [busy, setBusy] = useState(false);
  const [generation, setGeneration] = useState(0); // bump to restart polling
  const { copied, copy } = useCopy();
  const countdown = useCountdown(state && "expiresAt" in state ? state.expiresAt : undefined);
  const endpoint = `/api/pay/${orderId}`;

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const data = await request<PayState>(endpoint);
        if (stop) return;
        setState(data);
        setError(undefined);
        if (settled(data.status)) return;
      } catch (e) {
        if (!stop) setError(messageOf(e));
      }
      if (!stop) timer = setTimeout(poll, 3000);
    };
    poll();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [endpoint, generation]);

  const deposit = state && "deposit" in state ? state.deposit : null;
  const uri = deposit?.uri ?? deposit?.address;
  useEffect(() => {
    if (uri) QRCode.toDataURL(uri, { margin: 1, width: 240 }).then(setQr);
  }, [uri]);

  const act = async (init: RequestInit & { json?: unknown }, after?: () => void) => {
    setBusy(true);
    setError(undefined);
    try {
      await request(endpoint, init);
      after?.();
      setState(undefined);
      setGeneration((g) => g + 1);
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(false);
  };

  const start = () => chain && asset && act({ method: "POST", json: { chain, asset } });
  const changeRail = () =>
    act({ method: "DELETE" }, () => {
      setChain(undefined);
      setAsset(undefined);
      setQr(undefined);
    });
  const simulate = () => act({ method: "PUT" });

  if (!state) return <p className="text-center text-white/60">{error ?? "Memuat pembayaran..."}</p>;

  return (
    <div className="rounded-2xl bg-card border border-line p-6 max-w-lg mx-auto space-y-4">
      <div className="text-sm text-white/60">
        Order <span className="font-mono">{state.orderId}</span>
      </div>
      <div className="text-sm">
        {state.title} · <span className="text-brand font-bold">{formatMoney(state.total, state.currency)}</span>
      </div>

      {match(state)
        .with({ status: "SELECT" }, ({ rails }) => {
          const assets = pipe(
            rails,
            A.find((r) => r.chain === chain),
            (r) => r?.assets ?? [],
          );
          return (
            <>
              <Pick title="1. Pilih jaringan">
                {rails.map((r) => (
                  <Chip
                    key={r.chain}
                    active={chain === r.chain}
                    onClick={() => {
                      setChain(r.chain);
                      setAsset(r.assets.length === 1 ? r.assets[0]!.code : undefined);
                    }}
                  >
                    <TokenIcon src={r.iconUrl} name={r.label} />
                    {r.label}
                  </Chip>
                ))}
              </Pick>
              {chain && (
                <Pick title="2. Pilih aset">
                  {assets.map((a) => (
                    <Chip key={a.code} active={asset === a.code} onClick={() => setAsset(a.code)}>
                      <TokenIcon src={a.iconUrl} name={a.code} />
                      {a.code}
                    </Chip>
                  ))}
                </Pick>
              )}
              <button type="button" onClick={start} disabled={!chain || !asset || busy} className={buttonCls}>
                {busy ? "Memproses..." : asset && chain ? `Lanjut dengan ${asset}` : "Pilih jaringan dan aset"}
              </button>
            </>
          );
        })
        // Testnet reports PROCESSING right after confirm, before funds arrive, so key off the deposit.
        .with({ status: P.union("CREATED", "CONFIRMED", "PROCESSING"), deposit: P.nonNullable }, ({ deposit: d, canSimulate }) => {
          const received = Number(d.received);
          return (
            <>
              <div className="flex justify-center">
                <div className="rounded-xl bg-white p-2">{qr && <img src={qr} alt="QR deposit" width="240" height="240" />}</div>
              </div>
              <div className="text-center text-sm text-white/70">
                Kirim tepat{" "}
                <b className="inline-flex items-center gap-1 align-middle">
                  <TokenIcon src={d.assetIconUrl} name={d.asset} />
                  {d.asset}
                </b>{" "}
                di jaringan{" "}
                <b className="inline-flex items-center gap-1 align-middle">
                  <TokenIcon src={d.chainIconUrl} name={d.chainLabel} />
                  {d.chainLabel}
                </b>
                . Transfer di jaringan lain tidak akan masuk.
              </div>
              <CopyRow label="Jumlah" value={`${d.amount} ${d.asset}`} onCopy={() => copy("a", d.amount)} copied={copied === "a"} />
              <CopyRow label="Alamat" value={d.address} mono onCopy={() => copy("d", d.address)} copied={copied === "d"} />
              <div className="text-center text-sm text-white/60">
                Berlaku <span className="font-mono text-brand">{countdown}</span>
              </div>
              {received === 0 ? (
                <div className="flex justify-center gap-4 text-xs">
                  <button type="button" disabled={busy} onClick={changeRail} className="text-brand font-semibold disabled:opacity-40">
                    Ganti jaringan / aset
                  </button>
                  {canSimulate && (
                    <button type="button" disabled={busy} onClick={simulate} className="text-white/60 font-semibold disabled:opacity-40">
                      Simulasi bayar (testnet)
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-xs text-white/50 text-center">
                  Diterima {d.received} {d.asset}, menunggu konfirmasi. Kekurangan bisa ditambah sebelum kedaluwarsa.
                </div>
              )}
            </>
          );
        })
        .with({ status: P.union("CREATED", "CONFIRMED", "PROCESSING") }, () => (
          <Banner tone="text-brand">Dana diterima, menunggu konfirmasi jaringan...</Banner>
        ))
        .with({ status: "COMPLETED" }, () => <Banner tone="text-green-400">Pembayaran berhasil. Pesanan sedang diproses.</Banner>)
        .with({ status: P.union("FAILED", "EXPIRED") }, ({ status, retryHref }) => (
          <>
            <Banner tone="text-red-400">
              {status === "FAILED"
                ? "Pembayaran gagal. Silakan buat pembayaran baru."
                : "Pembayaran kedaluwarsa. Harga baru perlu persetujuanmu."}
            </Banner>
            <a href={retryHref} className={`block text-center leading-12 ${buttonCls}`}>
              Buat pembayaran baru
            </a>
          </>
        ))
        .exhaustive()}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
