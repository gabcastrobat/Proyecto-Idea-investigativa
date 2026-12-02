"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CAPACITY, LIQUIDS, type Tube, canPour, generateLevel, isComplete, isSolved, pour, usefulMoves } from "@/lib/arcade/tubes";
import { type FinishResult, useArcadeRun } from "@/lib/arcade-client";
import { confetti } from "@/lib/confetti";
import { playBlocked, playLose, playPour, playWin, vibrate } from "@/lib/sound";
import { ReviveSheet, RunResult } from "./ReviveSheet";

type Status = "loading" | "playing" | "revive" | "ending" | "over";
const MAX_UNDOS = 3;

export function Tubos() {
  const run = useArcadeRun("tubos");
  const [status, setStatus] = useState<Status>("loading");
  const [level, setLevel] = useState(1);
  const [history, setHistory] = useState<Tube[][]>([]);
  const [movesLeft, setMovesLeft] = useState(0);
  const [undos, setUndos] = useState(MAX_UNDOS);
  const [selected, setSelected] = useState<number | null>(null);
  const [shake, setShake] = useState<number | null>(null);
  const [revives, setRevives] = useState(0);
  const [won, setWon] = useState(false);
  const [result, setResult] = useState<FinishResult | null>(null);
  const tubes = history[history.length - 1] ?? [];

  const begin = useCallback(async () => {
    setStatus("loading");
    setResult(null);
    setWon(false);
    setSelected(null);
    setRevives(0);
    setUndos(MAX_UNDOS);
    const r = await run.start();
    if (!r) return;
    const l = generateLevel(r.level ?? 1);
    setLevel(l.level);
    setHistory([l.tubes]);
    setMovesLeft(l.moveLimit);
    setStatus("playing");
  }, [run.start]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { void begin(); }, [begin]);

  const finish = async (didWin: boolean) => {
    setStatus("ending");
    setResult(await run.finish({ won: didWin }));
    setStatus("over");
  };

  const tap = (i: number) => {
    if (status !== "playing") return;
    if (selected === null) {
      if (!tubes[i].length || isComplete(tubes[i])) return;
      setSelected(i);
      return;
    }
    if (selected === i) { setSelected(null); return; }
    if (!canPour(tubes, selected, i)) {
      playBlocked();
      setShake(i);
      setTimeout(() => setShake(null), 220);
      // Si tocó otro tubo con líquido, cambia la selección a ese.
      setSelected(tubes[i].length && !isComplete(tubes[i]) ? i : null);
      return;
    }
    const next = pour(tubes, selected, i);
    setHistory((h) => [...h, next]);
    setSelected(null);
    playPour();
    vibrate(15);
    const left = movesLeft - 1;
    setMovesLeft(left);
    if (isSolved(next)) {
      setWon(true);
      playWin();
      confetti();
      setTimeout(() => void finish(true), 700);
    } else if (left <= 0 || usefulMoves(next).length === 0) {
      setStatus("revive");
      setTimeout(() => { playLose(); vibrate([80, 60, 80]); }, 200);
    }
  };

  const undo = () => {
    if (status !== "playing" || history.length < 2 || undos <= 0) return;
    setHistory((h) => h.slice(0, -1));
    setUndos((u) => u - 1);
    setMovesLeft((m) => m + 1);
    setSelected(null);
  };

  const revive = () => {
    // Premio por acertar: un tubo vacío extra y 8 movimientos más.
    setHistory((h) => [...h, [...h[h.length - 1].map((t) => t.slice()), []]]);
    setMovesLeft((m) => Math.max(m, 0) + 8);
    setRevives((n) => n + 1);
    setStatus("playing");
  };

  const done = tubes.filter((t) => isComplete(t)).length;
  const colors = tubes.filter((t) => t.length).length && new Set(tubes.flat()).size;

  return (
    <div className="narrow arcade-shell">
      <div className="hud">
        <Link href="/arcade" className="icon-btn" aria-label="Volver a juegos">←</Link>
        <div className="hud-title">Tubos de Ensayo<small>Nivel {level} · {colors} colores</small></div>
        <div className="score" aria-live="polite"><b>{movesLeft}</b><span>movimientos</span></div>
      </div>
      {run.error && <p className="error" role="alert">{run.error} <button className="linkish" onClick={() => void begin()}>Reintentar</button></p>}

      <div className="card" style={{ position: "relative", padding: "0.5rem" }}>
        <div className="tubes" role="group" aria-label="Tubos">
          {tubes.map((t, i) => (
            <button
              key={i}
              type="button"
              className={`tube${selected === i ? " sel" : ""}${isComplete(t) ? " done" : ""}${shake === i ? " shake" : ""}`}
              style={{ "--cap": CAPACITY } as React.CSSProperties}
              onClick={() => tap(i)}
              aria-label={`Tubo ${i + 1}: ${t.length ? `${t.length} de ${CAPACITY}` : "vacío"}${isComplete(t) ? ", completo" : ""}`}
              aria-pressed={selected === i}
            >
              {t.map((c, k) => <span key={k} className="liquid" style={{ background: LIQUIDS[c] }} />)}
            </button>
          ))}
        </div>
        {status === "loading" && <div className="overlay-start"><p className="muted">Mezclando reactivos…</p></div>}
      </div>

      <div className="tube-row">
        <button className="btn ghost small" onClick={undo} disabled={status !== "playing" || history.length < 2 || undos <= 0}>↶ Deshacer ({undos})</button>
        <button className="btn ghost small" onClick={() => void begin()} disabled={status === "loading"}>↻ Reiniciar</button>
      </div>
      <p className="muted" style={{ textAlign: "center", fontSize: "var(--t-xs)" }}>
        Toca un tubo y luego otro para verter. Solo puedes verter sobre el mismo color o en un tubo vacío. {done > 0 && `Tubos listos: ${done}.`}
      </p>

      {status === "revive" && run.runId && <ReviveSheet runId={run.runId} revivesUsed={revives} onRevive={revive} onEnd={() => void finish(false)} />}
      {(status === "over" || status === "ending") && (
        <RunResult
          title={won ? `¡Nivel ${level} superado!` : "Sin movimientos"}
          score={won ? level : 0}
          unit={won ? "nivel" : "nivel no superado"}
          result={result}
          onAgain={() => void begin()}
          againLabel={won ? `Ir al nivel ${level + 1}` : "Reintentar nivel"}
        />
      )}
    </div>
  );
}
