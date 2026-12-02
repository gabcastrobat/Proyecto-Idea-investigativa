import { describe, expect, it } from "vitest";
import { replay, validateLayout } from "@/lib/game/engine";
import { DAILY_POOL, LEVELS, isUnlocked } from "@/lib/game/levels";
import { solve, stateKey } from "@/lib/game/solver";

describe("niveles generados", () => {
  it("tienen ids secuenciales y dificultad creciente dentro de cada categoría", () => {
    LEVELS.forEach((l, i) => expect(l.id).toBe(i + 1));
    for (const cat of ["novato", "intermedio", "experto", "clasicos"]) {
      const opt = LEVELS.filter((l) => l.category === cat).map((l) => l.optimal);
      expect(opt).toEqual([...opt].sort((a, b) => a - b));
    }
  });

  it("no hay tableros repetidos", () => {
    const keys = [...LEVELS, ...DAILY_POOL].map((l) => stateKey(l.board, l.pieces));
    expect(new Set(keys).size).toBe(keys.length);
  });

  // El test fuerte: el óptimo guardado coincide con el BFS y la solución gana de verdad.
  it.each([...LEVELS, ...DAILY_POOL].map((l) => [l.slug, l] as const))("%s: óptimo correcto y solución válida", (_, level) => {
    validateLayout(level.board, level.pieces);
    const { path } = solve(level.board, level.pieces);
    expect(path).not.toBeNull();
    expect(path!.length).toBe(level.optimal);
    expect(replay(level.board, level.pieces, path!).solved).toBe(true);
  });

  it("desbloqueo secuencial", () => {
    expect(isUnlocked(1, new Set())).toBe(true);
    expect(isUnlocked(2, new Set())).toBe(false);
    expect(isUnlocked(2, new Set([1]))).toBe(true);
    expect(isUnlocked(5, new Set([1, 2, 3]))).toBe(false);
  });
});
