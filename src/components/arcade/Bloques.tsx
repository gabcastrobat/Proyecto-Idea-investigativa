"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { type Grid, type Shape, SIZE, canPlace, emptyGrid, isGameOver, linesAfter, newTray, place, reviveBoard } from "@/lib/arcade/blocks";
import { type FinishResult, useArcadeRun } from "@/lib/arcade-client";
import { confetti } from "@/lib/confetti";
import { playBlocked, playClear, playLose, playPop, vibrate } from "@/lib/sound";
import { ReviveSheet, RunResult } from "./ReviveSheet";

interface TrayItem { shape: Shape; color: number }
type Status = "loading" | "playing" | "revive" | "ending" | "over";

const colorClass = (v: number) => (v === 2 ? " c1" : v === 3 ? " c2" : "");
const toTray = (shapes: Shape[]): TrayItem[] => shapes.map((shape) => ({ shape, color: 1 + Math.floor(Math.random() * 3) }));

export function Bloques() {
  const run = useArcadeRun("bloques");
  const [status, setStatus] = useState<Status>("loading");
  const [grid, setGrid] = useState<Grid>(emptyGrid);
  const [tray, setTray] = useState<(TrayItem | null)[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [revives, setRevives] = useState(0);
  const [flash, setFlash] = useState<Map<number, number>>(new Map());
  const [popup, setPopup] = useState<{ id: number; text: string } | null>(null);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [drag, setDrag] = useState<{ slot: number; x: number; y: number; lift: number; target: [number, number] | null } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;

  const begin = useCallback(async () => {
    setStatus("loading");
    setResult(null);
    const g = emptyGrid();
    setGrid(g);
    setTray(toTray(newTray(g)));
    setScore(0);
    setCombo(0);
    setRevives(0);
    if (await run.start()) setStatus("playing");
  }, [run.start]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { void begin(); }, [begin]);

  // ----- geometría del tablero -----
  const metrics = () => {
    const el = boardRef.current!;
    const rect = el.getBoundingClientRect();
    const pitch = (rect.width - 12 + 3) / SIZE;
    return { rect, pitch, cell: pitch - 3 };
  };

  const targetFor = (x: number, y: number, s: Shape, lift: number): [number, number] | null => {
    if (!boardRef.current) return null;
    const { rect, pitch } = metrics();
    const left = x - (s.w * pitch) / 2;
    const topY = y - lift - (s.h * pitch) / 2;
    const c = Math.round((left - rect.left - 6) / pitch);
    const r = Math.round((topY - rect.top - 6) / pitch);
    if (r < -1 || c < -1 || r > SIZE || c > SIZE) return null;
    return [r, c];
  };

  const onDown = (e: React.PointerEvent, slot: number) => {
    const item = tray[slot];
    if (status !== "playing" || !item) return;
    e.preventDefault();
    const { pitch } = metrics();
    const lift = e.pointerType === "touch" ? pitch * (item.shape.h / 2 + 1.4) : 0;
    setDrag({ slot, x: e.clientX, y: e.clientY, lift, target: targetFor(e.clientX, e.clientY, item.shape, lift) });
  };

  useEffect(() => {
    if (!drag) return;
    const item = tray[drag.slot]!;
    const move = (e: PointerEvent) => setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, target: targetFor(e.clientX, e.clientY, item.shape, d.lift) });
    const up = () => {
      const d = dragRef.current;
      setDrag(null);
      if (d?.target && canPlace(grid, item.shape, d.target[0], d.target[1])) drop(d.slot, d.target);
      else if (d?.target) playBlocked();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }); // se re-suscribe en cada render para leer el estado fresco

  function drop(slot: number, [r, c]: [number, number]) {
    const item = tray[slot]!;
    const res = place(grid, item.shape, r, c, item.color, combo);
    const newCombo = res.lines ? combo + 1 : 0;
    if (res.lines) {
      const snap = new Map<number, number>();
      const placed = grid.slice();
      item.shape.cells.forEach(([dr, dc]) => (placed[(r + dr) * SIZE + c + dc] = item.color));
      res.cleared.forEach((i) => snap.set(i, placed[i]));
      setFlash(snap);
      setTimeout(() => setFlash(new Map()), 400);
      playClear(res.lines);
      vibrate(res.lines > 1 ? [20, 30, 40] : 25);
      const words = ["", "¡Bien!", "¡Doble!", "¡Triple!", "¡Brutal!", "¡Épico!"];
      setPopup({ id: Date.now(), text: `${words[Math.min(res.lines, 5)]}${newCombo > 1 ? ` combo ×${newCombo}` : ""} +${res.points}` });
      if (res.lines >= 3) confetti();
    } else playPop();

    let nextTray = tray.map((t, i) => (i === slot ? null : t));
    if (nextTray.every((t) => !t)) nextTray = toTray(newTray(res.grid));
    setGrid(res.grid);
    setTray(nextTray);
    setScore((s) => s + res.points);
    setCombo(newCombo);
    if (isGameOver(res.grid, nextTray.map((t) => t?.shape ?? null))) {
      setStatus("revive");
      setTimeout(() => { playLose(); vibrate([80, 60, 80]); }, 250);
    }
  }

  const revive = () => {
    const { grid: g, tray: t } = reviveBoard(grid);
    setGrid(g);
    setTray(toTray(t));
    setRevives((n) => n + 1);
    setCombo(0);
    setStatus("playing");
  };

  const end = async () => {
    setStatus("ending");
    setResult(await run.finish({ score }));
    setStatus("over");
  };

  // ----- previsualización -----
  const item = drag ? tray[drag.slot] : null;
  const ghost = new Set<number>();
  let ghostOk = false;
  let willClear = new Set<number>();
  if (item && drag?.target) {
    const [r, c] = drag.target;
    ghostOk = canPlace(grid, item.shape, r, c);
    item.shape.cells.forEach(([dr, dc]) => {
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE) ghost.add(rr * SIZE + cc);
    });
    if (ghostOk) {
      const { rows, cols } = linesAfter(grid, item.shape, r, c);
      willClear = new Set([...rows.flatMap((row) => Array.from({ length: SIZE }, (_, j) => row * SIZE + j)), ...cols.flatMap((col) => Array.from({ length: SIZE }, (_, i) => i * SIZE + col))]);
    }
  }
  const pitch = boardRef.current ? metrics().pitch : 40;

  return (
    <div className="narrow arcade-shell">
      <div className="hud">
        <Link href="/arcade" className="icon-btn" aria-label="Volver a juegos">←</Link>
        <div className="hud-title">Bloques Musgo<small>Récord: {run.best}</small></div>
        <div className="score" aria-live="polite"><b>{score}</b><span>{combo > 1 ? `combo ×${combo}` : "puntos"}</span></div>
      </div>
      {run.error && <p className="error" role="alert">{run.error} <button className="linkish" onClick={() => void begin()}>Reintentar</button></p>}

      <div className="bq-board" ref={boardRef} role="grid" aria-label="Tablero de 8 por 8">
        {grid.map((v, i) => {
          const f = flash.get(i);
          let cls = "bq-cell";
          if (f) cls += ` f clearing${colorClass(f)}`;
          else if (willClear.has(i) && (v || ghost.has(i))) cls += " will-clear";
          else if (ghost.has(i) && !v) cls += ghostOk ? " ghost" : " ghost bad";
          else if (v) cls += ` f${colorClass(v)}`;
          return <div key={i} className={cls} />;
        })}
        {popup && <div key={popup.id} className="combo">{popup.text}</div>}
        {status === "loading" && <div className="overlay-start"><p className="muted">Preparando tablero…</p></div>}
      </div>

      <div className="bq-tray" aria-label="Piezas disponibles">
        {tray.map((t, i) => {
          if (!t) return <div key={i} className="bq-slot used" />;
          const fits = !isGameOver(grid, [t.shape]);
          return (
            <div key={i} className={`bq-slot${drag?.slot === i ? " used" : ""}${fits ? "" : " nofit"}`} onPointerDown={(e) => onDown(e, i)} aria-label={`Pieza de ${t.shape.cells.length} bloques`}>
              <PieceView shape={t.shape} color={t.color} size={t.shape.w > 3 || t.shape.h > 3 ? 12 : 16} />
            </div>
          );
        })}
      </div>
      <p className="muted" style={{ textAlign: "center", fontSize: "var(--t-xs)" }}>Arrastra las piezas al tablero. Llena filas o columnas para limpiarlas.</p>

      {item && drag && (
        <div className={`bq-drag`} style={{ left: drag.x - (item.shape.w * pitch) / 2, top: drag.y - drag.lift - (item.shape.h * pitch) / 2, gridTemplateColumns: `repeat(${item.shape.w}, ${pitch - 3}px)`, gridAutoRows: `${pitch - 3}px` }}>
          {Array.from({ length: item.shape.w * item.shape.h }, (_, k) => {
            const on = item.shape.cells.some(([r, c]) => r * item.shape.w + c === k);
            return <span key={k} className={on ? `bq-cell f${colorClass(item.color)}` : ""} />;
          })}
        </div>
      )}

      {status === "revive" && run.runId && <ReviveSheet runId={run.runId} revivesUsed={revives} onRevive={revive} onEnd={() => void end()} />}
      {(status === "over" || status === "ending") && (
        <RunResult title={result?.record ? "¡Superaste tu récord!" : "Sin espacio"} score={score} unit="puntos" result={result} onAgain={() => void begin()} />
      )}
    </div>
  );
}

function PieceView({ shape, color, size }: { shape: Shape; color: number; size: number }) {
  return (
    <div className={`bq-piece${colorClass(color)}`} style={{ gridTemplateColumns: `repeat(${shape.w}, ${size}px)` }} aria-hidden>
      {Array.from({ length: shape.w * shape.h }, (_, k) => {
        const on = shape.cells.some(([r, c]) => r * shape.w + c === k);
        return <span key={k} className={on ? "on" : ""} style={{ width: size, height: size }} />;
      })}
    </div>
  );
}
