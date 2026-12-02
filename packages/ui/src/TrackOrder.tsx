import { useState } from "react";
import { buttonCls, inputCls } from "./primitives";

/** "Cek transaksi": jump to an order by id. */
export default function TrackOrder({ notFound, example }: { notFound?: boolean; example: string }) {
  const [id, setId] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (id.trim()) window.location.href = `/order/${encodeURIComponent(id.trim())}`;
      }}
      className="max-w-lg mx-auto rounded-2xl bg-card border border-line p-6 space-y-4"
    >
      <h1 className="text-xl font-bold">Cek Transaksi</h1>
      {notFound && <p className="text-sm text-red-400">Order tidak ditemukan.</p>}
      <input required value={id} onChange={(e) => setId(e.target.value)} placeholder={`Masukkan ID order, mis. ${example}`} className={inputCls} />
      <button className={buttonCls}>Cek</button>
    </form>
  );
}
