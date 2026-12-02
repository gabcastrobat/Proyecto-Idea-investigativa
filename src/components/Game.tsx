"use client";
/**
 * Pantalla de juego.
 *
 * El navegador usa el mismo motor que el servidor para mover piezas al instante,
 * pero guarda TODAS las acciones (incluidos los "deshacer"). Al ganar, envía esa
 * lista al servidor, que la vuelve a jugar y decide estrellas y puntaje.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { confetti } from "@/lib/confetti";
import { type Action, DIRS, type Dir, type Move, type Piece, applyMove, buildGrid, isSolved, maxSteps } from "@/lib/game/engine";
import type { CompletionResult, PublicLevel } from "@/lib/game/service";
import { isMuted, playBlocked, playHint, playMove, playWin, setMuted } from "@/lib/sound";
import { pieceClass, pieceStyle } from "./BoardView";

type Mode = { levelId: number } | { daily: true };
type Status = "loading" | "playing" | "submitting" | "won" | "error";

interface Started { attemptId: string; level: PublicLevel; hintTokens: number }

const ARROWS: Record<Dir, string> = { U: "↑", D: "↓", L: "←", R: "→" };
const KEY_DIR: Record<string, Dir> = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R" };

const fmtTime = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function Game({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [level, setLevel] = useState<PublicLevel | null>(null);
  const [history, setHistory] = useState<Piece[][]>([]);
  const [actions, setActions] = useState<Action[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState<Move | null>(null);
  const [hintTokens, setHintTokens] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hintBusy, setHintBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [result, setResult] = useState<CompletionResult | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [muted, setMutedState] = useState(false);
  const [offset, setOffset] = useState<{ id: number; dx: number; dy: number } | null>(null);
  const [bumped, setBumped] = useState<number | null>(null);

  const floorRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x0: number; y0: number; axis: "x" | "y" | null; lim: Record<Dir, number> } | null>(null);

  // Clave estable: el objeto `mode` cambia de identidad cada vez que el servidor re-renderiza.
  const modeKey = "daily" in mode ? "daily" : String(mode.levelId);
  const pieces = history[history.length - 1] ?? [];
  const moves = history.length - 1;

  // ---------- Iniciar intento ----------
  const start = useCallback(async () => {
    setStatus("loading");
    setError(null);
    setResult(null);
    setShowResult(false);
    setHint(null);
    setHintsUsed(0);
    setSelected(null);
    setNotice(null);
    try {
      const body = modeKey === "daily" ? { daily: true } : { levelId: Number(modeKey) };
      const data = await api<Started>("/api/attempts", body);
      setAttemptId(data.attemptId);
      setLevel(data.level);
      setHintTokens(data.hintTokens);
      setHistory([data.level.pieces]);
      setActions([]);
      setStartedAt(Date.now());
      setStatus("playing");
    } catch (err) {
      setError((err as Error).message);
      setStatus("error");
    }
  }, [modeKey]);

  useEffect(() => {
    setMutedState(isMuted());
    void start();
  }, [start]);

  // Reloj visible (el tiempo oficial lo mide el servidor).
  useEffect(() => {
    if (status !== "playing") return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [status]);

  // ---------- Terminar ----------
  const finish = useCallback(
    async (finalActions: Action[]) => {
      if (!attemptId) return;
      setStatus("submitting");
      setNow(Date.now());
      playWin();
      try {
        const res = await api<CompletionResult>(`/api/attempts/${attemptId}/complete`, { actions: finalActions });
        setResult(res);
        setHintTokens(res.hintTokens);
        setStatus("won");
        confetti();
        setTimeout(() => setShowResult(true), 650); // deja ver la pieza dorada saliendo
        router.refresh(); // actualiza pistas y racha en la barra superior
      } catch (err) {
        setError((err as Error).message);
        setStatus("error");
      }
    },
    [attemptId, router],
  );

  // ---------- Mover ----------
  const doMove = useCallback(
    (move: Move) => {
      if (status !== "playing" || !level) return;
      let next: Piece[];
      try {
        next = applyMove(level.board, pieces, move);
      } catch {
        playBlocked();
        setBumped(move.piece);
        setTimeout(() => setBumped(null), 200);
        return;
      }
      playMove(move.steps);
      const nextActions = [...actions, move];
      setHistory((h) => [...h, next]);
      setActions(nextActions);
      setHint(null);
      setNotice(null);
      if (isSolved(level.board, next)) void finish(nextActions);
    },
    [status, level, pieces, actions, finish],
  );

  const undo = useCallback(() => {
    if (status !== "playing" || history.length < 2) return;
    setHistory((h) => h.slice(0, -1));
    setActions((a) => [...a, "UNDO"]);
    setHint(null);
    playMove(1);
  }, [status, history.length]);

  const askHint = async () => {
    if (!attemptId || status !== "playing") return;
    setHintBusy(true);
    setNotice(null);
    try {
      const res = await api<{ move: Move; hintTokens: number; free: boolean }>(`/api/attempts/${attemptId}/hint`, { actions });
      setHint(res.move);
      setSelected(res.move.piece);
      setHintTokens(res.hintTokens);
      setHintsUsed((n) => n + 1);
      playHint();
      if (!res.free) router.refresh();
    } catch (err) {
      setNotice((err as Error).message);
    } finally {
      setHintBusy(false);
    }
  };

  // ---------- Teclado ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "z" && (e.ctrlKey || e.metaKey)) || e.key === "Backspace") {
        e.preventDefault();
        undo();
        return;
      }
      const dir = KEY_DIR[e.key];
      if (dir && selected !== null) {
        e.preventDefault();
        doMove({ piece: selected, dir, steps: 1 });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, doMove, undo]);

  // ---------- Arrastre con puntero (mouse, dedo o lápiz) ----------
  const cell = () => (floorRef.current?.clientWidth ?? 320) / (level?.board.width ?? 4);

  const onPointerDown = (e: React.PointerEvent, id: number) => {
    if (status !== "playing" || !level) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const grid = buildGrid(level.board, pieces);
    const lim = Object.fromEntries((Object.keys(DIRS) as Dir[]).map((d) => [d, maxSteps(level.board, pieces, id, d, grid)])) as Record<Dir, number>;
    drag.current = { id, x0: e.clientX, y0: e.clientY, axis: null, lim };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (!d.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      d.axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
    }
    const c = cell();
    // La pieza sigue al dedo pero nunca atraviesa otras piezas ni el borde.
    if (d.axis === "x") setOffset({ id: d.id, dx: Math.max(-d.lim.L * c, Math.min(d.lim.R * c, dx)), dy: 0 });
    else setOffset({ id: d.id, dx: 0, dy: Math.max(-d.lim.U * c, Math.min(d.lim.D * c, dy)) });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.axis) {
      setSelected((s) => (s === d.id ? null : d.id)); // toque = seleccionar (para teclado)
      setOffset(null);
      return;
    }
    const c = cell();
    const raw = d.axis === "x" ? e.clientX - d.x0 : e.clientY - d.y0;
    const off = d.axis === "x" ? offset?.dx ?? 0 : offset?.dy ?? 0;
    const steps = Math.round(off / c);
    setOffset(null);
    setSelected(d.id);
    if (steps !== 0) {
      doMove({ piece: d.id, dir: d.axis === "x" ? (steps > 0 ? "R" : "L") : steps > 0 ? "D" : "U", steps: Math.abs(steps) });
    } else if (Math.abs(raw) > c * 0.3) {
      playBlocked();
      setBumped(d.id);
      setTimeout(() => setBumped(null), 200);
    }
  };

  // ---------- Render ----------
  if (status === "error" && !level) {
    return (
      <div className="wrap" style={{ paddingBlock: "3rem" }}>
        <p className="error" role="alert">{error}</p>
        <p style={{ marginTop: "1rem" }}><Link className="btn" href="/levels">Volver al mapa</Link></p>
      </div>
    );
  }
  if (!level) return <div className="wrap" style={{ paddingBlock: "3rem" }}><p className="muted">Preparando el tablero…</p></div>;

  const isDaily = "daily" in mode;
  const elapsed = startedAt ? Math.max(0, (status === "playing" ? now || startedAt : now) - startedAt) : 0;
  const won = status === "won" || status === "submitting";
  const hintPiece = hint ? pieces.find((p) => p.id === hint.piece) : null;

  return (
    <div className="wrap game">
      <div>
        <div
          className={`tray${won ? " won" : ""}`}
          style={{ "--cols": level.board.width, "--rows": level.board.height } as React.CSSProperties}
        >
          <div className="tray-floor" ref={floorRef} aria-label={`Tablero de ${level.board.width} por ${level.board.height}`}>
            {pieces.map((p) => {
              const off = offset?.id === p.id ? offset : null;
              const exit = won && p.id === 0 ? " + 120%" : "";
              const cls = [
                pieceClass(p),
                off ? "dragging" : "",
                selected === p.id ? "selected" : "",
                hint?.piece === p.id ? "hinted" : "",
                bumped === p.id ? "bump" : "",
              ].join(" ");
              return (
                <button
                  key={p.id}
                  type="button"
                  className={cls}
                  style={pieceStyle(level.board, p, off?.dx ?? 0, off?.dy ?? 0, exit)}
                  aria-label={`${p.id === 0 ? "Pieza lima" : `Pieza ${p.w}×${p.h}`} en columna ${p.x + 1}, fila ${p.y + 1}`}
                  aria-pressed={selected === p.id}
                  onPointerDown={(e) => onPointerDown(e, p.id)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={() => { drag.current = null; setOffset(null); }}
                  onFocus={() => setSelected(p.id)}
                >
                  <span className="block-face" />
                </button>
              );
            })}
            {hint && hintPiece && (
              <div className="hint-arrow" style={pieceStyle(level.board, hintPiece)} aria-live="polite">
                <span aria-label={`Pista: mueve ${hint.steps} casilla(s)`}>{ARROWS[hint.dir]}{hint.steps > 1 ? `×${hint.steps}` : ""}</span>
              </div>
            )}
          </div>
          <div className="tray-lip"><span /><span /><span /></div>
        </div>
        <p className="exit-label">Salida</p>
      </div>

      <div>
        <div className="game-head">
          <Link href={isDaily ? "/inicio" : "/levels"} className="back">← {isDaily ? "Inicio" : "Niveles"}</Link>
          <p className="eyebrow" style={{ marginTop: "0.4rem" }}>{isDaily ? "Desafío diario" : `Nivel ${level.id}`}</p>
          <h1>{level.name}</h1>
        </div>
        <div className="meter" aria-live="polite">
          <div><b>{moves}</b><span>movimientos</span></div>
          <div><b>{level.optimal}</b><span>óptimo</span></div>
          <div><b>{fmtTime(elapsed)}</b><span>tiempo</span></div>
        </div>

        <div className="controls">
          <button className="btn ghost" onClick={undo} disabled={status !== "playing" || moves === 0}>Deshacer</button>
          <button className="btn ghost" onClick={askHint} disabled={status !== "playing" || hintBusy}>
            {level.category === "tutorial" ? "Pista gratis" : `Pista (💡 ${hintTokens})`}
          </button>
          <button className="btn ghost" onClick={() => void start()} disabled={status === "submitting"}>Reiniciar</button>
          <button
            className="btn ghost"
            aria-pressed={muted}
            onClick={() => { setMuted(!muted); setMutedState(!muted); }}
          >
            {muted ? "Activar sonido" : "Silenciar"}
          </button>
        </div>
        {notice && <p className="error" role="alert" style={{ marginTop: "1rem" }}>{notice}</p>}
        {status === "error" && error && (
          <p className="error" role="alert" style={{ marginTop: "1rem" }}>
            {error} <button className="linkish" onClick={() => void start()}>Reintentar</button>
          </p>
        )}

        {level.tutorial && (
          <div className="tutorial">
            <ol>{level.tutorial.map((t) => <li key={t}>{t}</li>)}</ol>
          </div>
        )}
        <p className="star-goal">
          3 estrellas: {level.optimal} {level.optimal === 1 ? "movimiento" : "movimientos"} sin pistas. 2 estrellas: hasta {Math.ceil(level.optimal * 1.5)}.
          {hintsUsed > 0 && " Ya usaste pistas en este intento, así que el máximo es 2."}
          {" "}En computador: toca una pieza y usa las flechas; Ctrl+Z deshace.
        </p>
      </div>

      {showResult && result && (
        <ResultDialog result={result} isDaily={isDaily} onReplay={() => void start()} />
      )}
    </div>
  );
}

function ResultDialog({ result, isDaily, onReplay }: { result: CompletionResult; isDaily: boolean; onReplay: () => void }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const r = result.records;
  return (
    <div className="result" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <div className="result-card">
        <h2 id="result-title" ref={ref} tabIndex={-1}>{isDaily ? "Desafío del día completado" : "¡Nivel superado!"}</h2>
        {!isDaily && (
          <div className="stars" aria-label={`${result.stars} de 3 estrellas`}>
            {[1, 2, 3].map((i) => <span key={i} className={i <= result.stars ? "on" : "off"}>★</span>)}
          </div>
        )}
        <div className="result-stats">
          <div><b>{result.moves}</b><span>movimientos (óptimo {result.optimal})</span></div>
          <div><b>{fmtTime(result.timeMs)}</b><span>tiempo</span></div>
          <div><b>{result.score}</b><span>puntos</span></div>
        </div>
        {!r.firstClear && (r.score || r.moves || r.time) && (
          <p className="record">
            Nueva marca personal: {[r.score && "puntaje", r.moves && "movimientos", r.time && "tiempo"].filter(Boolean).join(", ")}
          </p>
        )}
        {result.daily && <p style={{ marginTop: "0.5rem" }}>🔥 Racha: {result.daily.streak} {result.daily.streak === 1 ? "día" : "días"} (mejor: {result.daily.longestStreak})</p>}
        {result.hintReward > 0 && <p style={{ marginTop: "0.5rem" }}>💡 Ganaste {result.hintReward} {result.hintReward === 1 ? "pista" : "pistas"}.</p>}
        <div className="reward-strip">
          <span className="pill">+{result.rewards.xpGained} XP</span>
          <span className="pill">+{result.rewards.coinsGained} 🍄</span>
        </div>
        {result.rewards.leveledUp && <div className="levelup">⬆ ¡Subiste al nivel {result.rewards.level}!</div>}
        {result.achievements.length + result.rewards.achievements.length > 0 && (
          <ul className="unlocks" aria-label="Logros desbloqueados">
            {[...result.achievements, ...result.rewards.achievements].map((a) => (
              <li key={a.key}><span className="ico" aria-hidden>{a.icon}</span><span><b>{a.title}</b><br />{a.description}</span></li>
            ))}
          </ul>
        )}
        <div className="result-actions">
          {result.nextLevelId && <Link className="btn" href={`/play/${result.nextLevelId}`}>Siguiente nivel</Link>}
          {isDaily && <Link className="btn" href="/leaderboard?tab=daily">Ver tabla del día</Link>}
          <button className="btn ghost" onClick={onReplay}>Jugar otra vez</button>
          <Link className="btn ghost" href="/levels">Mapa de niveles</Link>
        </div>
      </div>
    </div>
  );
}
