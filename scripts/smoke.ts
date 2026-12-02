/**
 * Prueba de humo de punta a punta contra un servidor corriendo.
 *   npm run dev   (en otra terminal)
 *   npx tsx scripts/smoke.ts http://localhost:3000
 * Registra un usuario nuevo, juega niveles con el solver y revisa que el servidor
 * rechace trampas (movimientos ilegales, niveles bloqueados, doble envío, sin sesión).
 */
import { BOARD_4x5, getLevel } from "../src/lib/game/levels";
import { dailyLevel, gameDate } from "../src/lib/game/daily";
import { solve } from "../src/lib/game/solver";
import type { Move } from "../src/lib/game/engine";

const BASE = process.argv[2] ?? "http://localhost:3000";
let cookie = "";
let failures = 0;

async function call(path: string, body?: unknown, method = "POST") {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", Origin: BASE, ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
  const set = res.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

function check(name: string, ok: boolean, extra?: unknown) {
  console.log(`${ok ? "✔" : "✘"} ${name}`);
  if (!ok) { failures++; if (extra !== undefined) console.log("   →", JSON.stringify(extra)); }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pathFor = (levelId: number): Move[] => solve(BOARD_4x5, getLevel(levelId)!.pieces).path!;

async function play(levelId: number | "daily", extra: (Move | "UNDO")[] = []) {
  const start = await call("/api/attempts", levelId === "daily" ? { daily: true } : { levelId });
  if (start.status !== 201) return { start, done: null };
  const path = pathFor(start.data.level.id);
  await sleep(path.length * 120 + 50);
  const done = await call(`/api/attempts/${start.data.attemptId}/complete`, { actions: [...extra, ...path] });
  return { start, done };
}

const user = `smoke_${Date.now().toString(36)}`;
const pass = "clave-segura-123";

check("sin sesión, /api/attempts responde 401", (await call("/api/attempts", { levelId: 1 })).status === 401);
const weak = await call("/api/auth/register", { username: "ab", password: "123" });
check("registro rechaza datos inválidos (400)", weak.status === 400, weak);
check("registro correcto (201)", (await call("/api/auth/register", { username: user, password: pass })).status === 201);
check("usuario duplicado (409)", (await call("/api/auth/register", { username: user, password: pass })).status === 409);
check("origen ajeno bloqueado (403)", (await fetch(BASE + "/api/attempts", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example", Cookie: cookie }, body: "{}" })).status === 403);

const locked = await call("/api/attempts", { levelId: 3 });
check("nivel 3 bloqueado sin completar el 2 (403)", locked.status === 403, locked);

// Nivel 1 perfecto → 3 estrellas y logros
const l1 = await play(1);
check("nivel 1 completado con 3 estrellas", l1.done?.status === 200 && l1.done.data.stars === 3, l1.done);
check("logro 'Primer paso' desbloqueado", l1.done?.data.achievements.some((a: { key: string }) => a.key === "first_win"));

// Nivel 2 con pista gratis (tutorial) → máximo 2 estrellas
const s2 = await call("/api/attempts", { levelId: 2 });
const hint = await call(`/api/attempts/${s2.data.attemptId}/hint`, { actions: [] });
check("pista devuelve el primer movimiento óptimo", hint.status === 200 && JSON.stringify(hint.data.move) === JSON.stringify(pathFor(2)[0]), hint);
const illegal = await call(`/api/attempts/${s2.data.attemptId}/complete`, { actions: [{ piece: 0, dir: "U", steps: 9 }] });
check("movimiento ilegal rechazado (400)", illegal.status === 400, illegal);
const unsolved = await call(`/api/attempts/${s2.data.attemptId}/complete`, { actions: [] });
check("tablero sin resolver rechazado (400)", unsolved.status === 400, unsolved);
await sleep(400);
const d2 = await call(`/api/attempts/${s2.data.attemptId}/complete`, { actions: pathFor(2) });
check("con pista el máximo es 2 estrellas", d2.data?.stars === 2, d2.data);
const again = await call(`/api/attempts/${s2.data.attemptId}/complete`, { actions: pathFor(2) });
check("doble envío del mismo intento rechazado (409)", again.status === 409, again);

// Nivel 3 con un deshacer → camino final válido
const first = pathFor(3)[0];
const l3 = await play(3, [first, "UNDO"]);
check("nivel 3 con deshacer cuenta solo el camino final", l3.done?.data.moves === getLevel(3)!.optimal && l3.done?.data.undoCount === 1, l3.done?.data);
check("tutorial completo → logro 'Aprendiz'", l3.done?.data.achievements.some((a: { key: string }) => a.key === "tutorial_done"));

// Nivel 4 sin pistas → recompensa de pista
const l4 = await play(4);
check("resolver sin pistas da +1 pista", l4.done?.data.hintReward >= 1, l4.done?.data);

// Desafío diario
const daily = await play("daily");
check("desafío diario usa el tablero del día", daily.start.data?.level.id === dailyLevel(gameDate()).id);
check("desafío diario completado con racha 1", daily.done?.data.daily?.streak === 1, daily.done?.data);

// Amigos y clasificación
check("no puedes agregarte a ti mismo (400)", (await call("/api/friends", { username: user })).status === 400);
check("agregar usuario inexistente (404)", (await call("/api/friends", { username: "no_existe_jamas" })).status === 404);
const board = await fetch(`${BASE}/leaderboard?tab=global`, { headers: { Cookie: cookie } }).then((r) => r.text());
check("la clasificación global muestra al jugador", board.includes(user));

// Cerrar sesión invalida el token
const old = cookie;
await call("/api/auth/logout");
check("tras cerrar sesión el token viejo ya no sirve (401)", (await fetch(BASE + "/api/attempts", { method: "POST", headers: { "Content-Type": "application/json", Cookie: old }, body: JSON.stringify({ levelId: 1 }) })).status === 401);
const bad = await call("/api/auth/login", { username: user, password: "otra-clave-mala" });
check("login con clave incorrecta (401)", bad.status === 401);
check("login correcto (200)", (await call("/api/auth/login", { username: user, password: pass })).status === 200);

console.log(failures ? `\n${failures} verificaciones fallaron` : "\nTodo OK");
process.exit(failures ? 1 : 0);
