"use client";
/** Hook para abrir y cerrar partidas arcade contra el servidor. */
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { api } from "@/lib/client";
import type { GameKey } from "@/lib/progress";
import type { FinishResult } from "@/lib/platform/service";

export type { FinishResult };

export function useArcadeRun(game: GameKey) {
  const [runId, setRunId] = useState<string | null>(null);
  const [best, setBest] = useState(0);
  const [level, setLevel] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const finishing = useRef(false);
  const router = useRouter();

  const start = useCallback(async () => {
    setError(null);
    finishing.current = false;
    try {
      const r = await api<{ runId: string; level: number | null; best: number }>("/api/arcade/runs", { game });
      setRunId(r.runId);
      setBest(r.best);
      setLevel(r.level);
      return r;
    } catch (e) {
      setError((e as Error).message);
      return null;
    }
  }, [game]);

  const finish = useCallback(
    async (payload: { score?: number; won?: boolean }): Promise<FinishResult | null> => {
      if (!runId || finishing.current) return null;
      finishing.current = true;
      try {
        const r = await api<FinishResult>(`/api/arcade/runs/${runId}`, payload);
        setBest(r.best);
        router.refresh(); // actualiza nivel y esporas en la barra superior
        return r;
      } catch (e) {
        setError((e as Error).message);
        return null;
      }
    },
    [runId, router],
  );

  return { runId, best, level, error, start, finish };
}
