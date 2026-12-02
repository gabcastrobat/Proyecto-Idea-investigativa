"use client";
/**
 * Pulso Neón — runner de un toque. El cuadro avanza solo; toca (o mantén)
 * para saltar púas y subir a bloques. La velocidad crece con la distancia y
 * el fondo late a 128 BPM.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { type FinishResult, useArcadeRun } from "@/lib/arcade-client";
import { isMuted, playJump, playLose, playPop, vibrate } from "@/lib/sound";
import { ReviveSheet, RunResult } from "./ReviveSheet";

const W = 400, H = 240, G = 196, P = 22, PX = 90;
const GRAV = 2600, JUMP = -760, STEP = 1 / 120;
const BEAT = 60 / 128;
const PX_PER_M = 25;

type Ob = { kind: "spike"; x: number; n: number } | { kind: "block"; x: number; w: number; h: number };
interface World {
  dist: number; y: number; vy: number; ground: boolean; rot: number; alive: boolean; invuln: number;
  holding: boolean; buffer: number; obs: Ob[]; nextX: number; beat: number; pulse: number;
  parts: { x: number; y: number; vx: number; vy: number; life: number; c: string }[];
}

type Status = "loading" | "ready" | "playing" | "revive" | "ending" | "over";

const speedAt = (dist: number) => 250 + Math.min(170, dist / 60);

function freshWorld(): World {
  return { dist: 0, y: G - P, vy: 0, ground: true, rot: 0, alive: true, invuln: 0, holding: false, buffer: 0, obs: [], nextX: W + 220, beat: 0, pulse: 0, parts: [] };
}

/** Agrega el siguiente patrón de obstáculos (más variado a medida que avanzas). */
function spawn(w: World) {
  const sp = speedAt(w.dist);
  const meters = w.dist / PX_PER_M;
  const r = Math.random();
  let x = w.nextX;
  if (meters < 40 || r < 0.35) {
    const n = meters < 60 ? 1 + (Math.random() < 0.4 ? 1 : 0) : 1 + Math.floor(Math.random() * 3);
    w.obs.push({ kind: "spike", x, n });
    x += n * 20;
  } else if (r < 0.6) {
    const bw = 40 + Math.floor(Math.random() * 70), bh = 24 + Math.floor(Math.random() * 30);
    w.obs.push({ kind: "block", x, w: bw, h: bh });
    x += bw;
    if (meters > 120 && Math.random() < 0.5) { w.obs.push({ kind: "spike", x: x + 10, n: 2 }); x += 50; }
  } else if (r < 0.8) {
    // escalera
    w.obs.push({ kind: "block", x, w: 50, h: 28 }, { kind: "block", x: x + 50, w: 60, h: 58 });
    x += 110;
  } else {
    // púas con bloque de respiro en medio
    w.obs.push({ kind: "spike", x, n: 2 }, { kind: "block", x: x + 40 + sp * 0.35, w: 46, h: 34 });
    x += 86 + sp * 0.35;
  }
  w.nextX = x + sp * (0.55 + Math.random() * 0.65);
}

function burst(w: World, x: number, y: number, n: number, c: string) {
  for (let i = 0; i < n; i++) w.parts.push({ x, y, vx: (Math.random() - 0.4) * 260, vy: -Math.random() * 260, life: 0.6 + Math.random() * 0.4, c });
}

/** Un paso fijo de física. Devuelve false si el jugador chocó. */
function step(w: World, dt: number): boolean {
  const sp = speedAt(w.dist);
  w.dist += sp * dt;
  w.invuln = Math.max(0, w.invuln - dt);
  w.buffer = Math.max(0, w.buffer - dt);
  w.beat += dt;
  if (w.beat >= BEAT) { w.beat -= BEAT; w.pulse = 1; if (!isMuted() && w.alive) beatTick(); }
  w.pulse = Math.max(0, w.pulse - dt * 3);

  if (w.ground && (w.buffer > 0 || w.holding)) {
    w.vy = JUMP; w.ground = false; w.buffer = 0;
    playJump();
  }
  const prevBottom = w.y + P;
  w.vy += GRAV * dt;
  w.y += w.vy * dt;
  w.ground = false;
  if (w.y + P >= G) { w.y = G - P; w.vy = 0; w.ground = true; }

  const px = w.dist + PX;
  for (const o of w.obs) {
    if (o.kind === "block") {
      if (px + P <= o.x || px >= o.x + o.w) continue;
      const top = G - o.h;
      if (w.vy >= 0 && prevBottom <= top + 6 && w.y + P >= top) { w.y = top - P; w.vy = 0; w.ground = true; }
      else if (w.y + P > top + 6 && w.invuln <= 0) return false;
    } else {
      for (let i = 0; i < o.n; i++) {
        const sx = o.x + i * 20;
        if (px + P - 3 > sx + 6 && px + 3 < sx + 14 && w.y + P - 2 > G - 14 && w.invuln <= 0) return false;
      }
    }
  }
  if (w.ground) w.rot = Math.round(w.rot / (Math.PI / 2)) * (Math.PI / 2);
  else w.rot += dt * (Math.PI / 0.58);

  if (Math.random() < 0.5) w.parts.push({ x: px - 2, y: w.y + P - 3, vx: -40 - Math.random() * 40, vy: -Math.random() * 30, life: 0.35, c: "#d7ff44" });
  for (const p of w.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.life -= dt; }
  w.parts = w.parts.filter((p) => p.life > 0);
  w.obs = w.obs.filter((o) => o.x + (o.kind === "block" ? o.w : o.n * 20) > w.dist - 40);
  while (w.nextX < w.dist + W + 200) spawn(w);
  return true;
}

let actx: AudioContext | null = null;
function beatTick() {
  try {
    actx ??= new AudioContext();
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.15);
  } catch { /* sin audio */ }
}

function draw(c: CanvasRenderingContext2D, w: World) {
  c.fillStyle = "#1a1a1a";
  c.fillRect(0, 0, W, H);
  // rejilla que late
  const off = (w.dist * 0.35) % 40;
  c.strokeStyle = `rgba(56,102,65,${0.35 + w.pulse * 0.45})`;
  c.lineWidth = 1;
  c.beginPath();
  for (let x = -off; x < W; x += 40) { c.moveTo(x, 0); c.lineTo(x, G); }
  for (let y = G - 40; y > 0; y -= 40) { c.moveTo(0, y); c.lineTo(W, y); }
  c.stroke();
  // suelo
  c.fillStyle = "#1f3824";
  c.fillRect(0, G, W, H - G);
  c.fillStyle = "#d7ff44";
  c.shadowColor = "#d7ff44"; c.shadowBlur = 8 + w.pulse * 10;
  c.fillRect(0, G, W, 2);
  c.shadowBlur = 0;
  c.fillStyle = "rgba(215,255,68,0.12)";
  const gOff = w.dist % 24;
  for (let x = -gOff; x < W; x += 24) c.fillRect(x, G + 12, 12, 3);

  for (const o of w.obs) {
    const sx = o.x - w.dist;
    if (o.kind === "block") {
      const top = G - o.h;
      c.fillStyle = "#386641"; c.fillRect(sx, top, o.w, o.h);
      c.fillStyle = "#2c5234"; c.fillRect(sx + 5, top + 6, o.w - 10, o.h - 6);
      c.fillStyle = "#d7ff44"; c.fillRect(sx, top, o.w, 3);
    } else {
      for (let i = 0; i < o.n; i++) {
        const x = sx + i * 20;
        c.beginPath(); c.moveTo(x, G); c.lineTo(x + 10, G - 20); c.lineTo(x + 20, G); c.closePath();
        c.fillStyle = "#2c5234"; c.fill();
        c.strokeStyle = "#d7ff44"; c.lineWidth = 1.5; c.stroke();
      }
    }
  }
  for (const p of w.parts) { c.globalAlpha = Math.max(0, p.life * 1.6); c.fillStyle = p.c; c.fillRect(p.x - w.dist, p.y, 4, 4); }
  c.globalAlpha = 1;

  if (w.alive && !(w.invuln > 0 && Math.floor(w.invuln * 10) % 2 === 0)) {
    c.save();
    c.translate(PX + P / 2, w.y + P / 2);
    c.rotate(w.rot);
    c.shadowColor = "#d7ff44"; c.shadowBlur = 14;
    c.fillStyle = "#d7ff44"; c.fillRect(-P / 2, -P / 2, P, P);
    c.shadowBlur = 0;
    c.fillStyle = "#1a1a1a"; c.fillRect(-5, -5, 10, 10);
    c.fillStyle = "#386641"; c.fillRect(-P / 2 + 3, -P / 2 + 3, 5, 5);
    c.restore();
  }
}

export function Pulso() {
  const run = useArcadeRun("pulso");
  const [status, setStatus] = useState<Status>("loading");
  const [meters, setMeters] = useState(0);
  const [revives, setRevives] = useState(0);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [milestone, setMilestone] = useState<{ id: number; text: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const world = useRef<World>(freshWorld());
  const statusRef = useRef(status);
  statusRef.current = status;

  const begin = useCallback(async () => {
    setStatus("loading");
    setResult(null);
    setRevives(0);
    setMeters(0);
    world.current = freshWorld();
    if (await run.start()) setStatus("ready");
  }, [run.start]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { void begin(); }, [begin]);

  // Lienzo nítido en pantallas de alta densidad.
  useEffect(() => {
    const cv = canvasRef.current!;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    const c = cv.getContext("2d")!;
    c.scale(dpr, dpr);
    draw(c, world.current);
  }, []);

  // Bucle principal con paso fijo.
  useEffect(() => {
    if (status !== "playing") {
      const c = canvasRef.current?.getContext("2d");
      if (c) draw(c, world.current);
      return;
    }
    const c = canvasRef.current!.getContext("2d")!;
    let last = performance.now(), acc = 0, raf = 0, lastM = -1, lastMilestone = Math.floor(world.current.dist / PX_PER_M / 100);
    const frame = (now: number) => {
      acc += Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = world.current;
      while (acc >= STEP && w.alive) {
        acc -= STEP;
        if (!step(w, STEP)) {
          w.alive = false;
          burst(w, w.dist + PX + P / 2, w.y + P / 2, 30, "#d7ff44");
          burst(w, w.dist + PX + P / 2, w.y + P / 2, 12, "#f2f2f2");
          playLose(); vibrate([90, 50, 90]);
          setTimeout(() => statusRef.current === "playing" && setStatus("revive"), 650);
        }
      }
      if (!w.alive) { for (const p of w.parts) { p.x += p.vx / 60; p.y += p.vy / 60; p.vy += 10; p.life -= 1 / 60; } }
      draw(c, w);
      const m = Math.floor(w.dist / PX_PER_M);
      if (m !== lastM) { lastM = m; setMeters(m); }
      const ms = Math.floor(m / 100);
      if (ms > lastMilestone) { lastMilestone = ms; setMilestone({ id: now, text: `${ms * 100} m` }); playPop(); vibrate(20); }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [status]);

  // Entrada: tocar / mantener, o Espacio / flecha arriba.
  const press = useCallback(() => {
    const st = statusRef.current;
    if (st === "ready") { setStatus("playing"); world.current.buffer = 0.12; world.current.holding = true; return; }
    if (st !== "playing") return;
    world.current.holding = true;
    world.current.buffer = 0.12;
  }, []);
  const release = useCallback(() => { world.current.holding = false; }, []);
  useEffect(() => {
    const down = (e: KeyboardEvent) => { if ((e.code === "Space" || e.code === "ArrowUp") && !e.repeat) { e.preventDefault(); press(); } };
    const up = (e: KeyboardEvent) => { if (e.code === "Space" || e.code === "ArrowUp") release(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [press, release]);

  const revive = () => {
    const w = world.current;
    const px = w.dist + PX;
    w.obs = w.obs.filter((o) => o.x > px + 420);
    w.nextX = Math.max(w.nextX, px + 420);
    w.y = G - P; w.vy = 0; w.ground = true; w.alive = true; w.invuln = 1.6; w.holding = false; w.rot = 0;
    setRevives((n) => n + 1);
    setStatus("ready");
  };

  const end = async () => {
    setStatus("ending");
    setResult(await run.finish({ score: meters }));
    setStatus("over");
  };

  const toNext = (meters % 100) / 100;

  return (
    <div className="narrow arcade-shell">
      <div className="hud">
        <Link href="/arcade" className="icon-btn" aria-label="Volver a juegos">←</Link>
        <div className="hud-title">Pulso Neón<small>Récord: {run.best} m</small></div>
        <div className="score" aria-live="off"><b>{meters} m</b><span>distancia</span></div>
      </div>
      <div className="pulse-progress" aria-hidden><span style={{ width: `${toNext * 100}%` }} /></div>
      {run.error && <p className="error" role="alert">{run.error} <button className="linkish" onClick={() => void begin()}>Reintentar</button></p>}

      <div
        className="pulse-wrap"
        onPointerDown={(e) => { e.preventDefault(); press(); }}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={release}
        onContextMenu={(e) => e.preventDefault()}
        role="application"
        aria-label="Pulso Neón. Toca o pulsa espacio para saltar."
      >
        <canvas ref={canvasRef} style={{ aspectRatio: `${W} / ${H}` }} />
        {milestone && <div key={milestone.id} className="combo">{milestone.text}</div>}
        {(status === "ready" || status === "loading") && (
          <div className="overlay-start">
            <h2>{status === "loading" ? "Cargando…" : revives > 0 ? "¡Sigue!" : "Toca para empezar"}</h2>
            <p className="muted" style={{ fontSize: "var(--t-sm)" }}>Toca para saltar · mantén presionado para saltos seguidos</p>
          </div>
        )}
      </div>
      <p className="muted" style={{ textAlign: "center", fontSize: "var(--t-xs)" }}>Esquiva las púas, sube a los bloques y no choques de frente. En computador: Espacio.</p>

      {status === "revive" && run.runId && <ReviveSheet runId={run.runId} revivesUsed={revives} onRevive={revive} onEnd={() => void end()} />}
      {(status === "over" || status === "ending") && (
        <RunResult title={result?.record ? "¡Nuevo récord de distancia!" : "¡Choque!"} score={meters} unit="metros" result={result} onAgain={() => void begin()} />
      )}
    </div>
  );
}
