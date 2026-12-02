"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";
import { playHint } from "@/lib/sound";

export function BuyHint({ price, coins }: { price: number; coins: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div>
      <button
        className="btn small"
        disabled={busy || coins < price}
        onClick={async () => {
          setBusy(true);
          setMsg(null);
          try {
            const r = await api<{ hintTokens: number }>("/api/shop/hint", {});
            playHint();
            setMsg({ ok: true, text: `¡Listo! Ahora tienes ${r.hintTokens} 💡` });
            router.refresh();
          } catch (e) {
            setMsg({ ok: false, text: (e as Error).message });
          } finally {
            setBusy(false);
          }
        }}
      >
        Canjear · {price} 🍄
      </button>
      {msg && <p className={msg.ok ? "lime" : "error"} role="status" style={{ fontSize: "var(--t-xs)", marginTop: "0.3rem" }}>{msg.text}</p>}
    </div>
  );
}
