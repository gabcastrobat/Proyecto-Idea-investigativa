"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";
import { confetti } from "@/lib/confetti";
import { playWin } from "@/lib/sound";

export function MissionClaim({ ready, claimed, xp, coins }: { ready: boolean; claimed: boolean; xp: number; coins: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (claimed) return <p className="muted" style={{ fontSize: "var(--t-sm)" }}>✅ Recompensa de hoy reclamada. Vuelve mañana.</p>;
  return (
    <>
      <button
        className="btn wide"
        disabled={!ready || busy}
        onClick={async () => {
          setBusy(true);
          try {
            await api("/api/missions/claim", {});
            playWin();
            confetti();
            router.refresh();
          } catch (e) {
            setMsg((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {ready ? `Reclamar +${xp} XP y +${coins} 🍄` : `Completa todo: +${xp} XP y +${coins} 🍄`}
      </button>
      {msg && <p className="error" role="alert">{msg}</p>}
    </>
  );
}
