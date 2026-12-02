import { describe, expect, it } from "vitest";
import { SHAPES, SIZE, anyFit, canPlace, emptyGrid, isGameOver, newTray, place, reviveBoard } from "@/lib/arcade/blocks";
import { CAPACITY, canPour, generateLevel, isSolved, pour, solve } from "@/lib/arcade/tubes";

const shape = (id: string) => SHAPES.find((s) => s.id === id)!;

describe("Bloques Musgo", () => {
  it("coloca piezas y limpia una fila completa", () => {
    let g = emptyGrid();
    g = place(g, shape("4h"), 0, 0, 1, 0).grid;
    const r = place(g, shape("4h"), 0, 4, 1, 0);
    expect(r.lines).toBe(1);
    expect(r.grid.slice(0, SIZE).every((c) => c === 0)).toBe(true);
    expect(r.points).toBeGreaterThan(4);
  });

  it("no permite colocar fuera del tablero ni encima de otra pieza", () => {
    const g = place(emptyGrid(), shape("1"), 0, 0, 1, 0).grid;
    expect(canPlace(g, shape("1"), 0, 0)).toBe(false);
    expect(canPlace(g, shape("5h"), 0, 4)).toBe(false);
  });

  it("el combo multiplica el bono de líneas", () => {
    let g = emptyGrid();
    g = place(g, shape("4h"), 0, 0, 1, 0).grid;
    expect(place(g, shape("4h"), 0, 4, 1, 3).points).toBeGreaterThan(place(g, shape("4h"), 0, 4, 1, 0).points);
  });

  it("detecta fin de partida y la segunda oportunidad libera espacio", () => {
    // Tablero en damero: no cabe nada de 2 o más celdas.
    const g = emptyGrid().map((_, i) => ((Math.floor(i / SIZE) + (i % SIZE)) % 2 === 0 ? 1 : 0));
    expect(isGameOver(g, [shape("2h"), shape("sq2"), shape("3v")])).toBe(true);
    const { grid, tray } = reviveBoard(g);
    expect(tray.some((s) => anyFit(grid, s))).toBe(true);
  });

  it("las bandejas nuevas traen al menos una pieza que cabe", () => {
    const g = emptyGrid();
    for (let i = 0; i < 20; i++) expect(newTray(g).some((s) => anyFit(g, s))).toBe(true);
  });
});

describe("Tubos de Ensayo", () => {
  it("solo vierte sobre el mismo color o en un tubo vacío", () => {
    const tubes = [[1, 2], [3, 2], [], [1, 3]];
    expect(canPour(tubes, 0, 1)).toBe(true);
    expect(canPour(tubes, 0, 3)).toBe(false);
    expect(canPour(tubes, 2, 0)).toBe(false);
    expect(pour(tubes, 0, 2)[2]).toEqual([2]);
  });

  it("vierte toda la racha superior del mismo color que quepa", () => {
    expect(pour([[1, 2, 2, 2], [3, 2]], 0, 1, 4)).toEqual([[1, 2], [3, 2, 2, 2]]); // caben 2 de 3
    expect(pour([[1, 2, 2], []], 0, 1, 4)).toEqual([[1], [2, 2]]);
  });

  it("los niveles 1–30 tienen solución verificada y son deterministas", () => {
    for (let level = 1; level <= 30; level++) {
      const l = generateLevel(level);
      expect(l.tubes.flat().length).toBe(l.tubes.filter((t) => t.length).length * CAPACITY);
      let state = l.tubes;
      const sol = solve(state)!;
      expect(sol).not.toBeNull();
      for (const [a, b] of sol) state = pour(state, a, b);
      expect(isSolved(state)).toBe(true);
      expect(l.moveLimit).toBeGreaterThanOrEqual(l.solution);
    }
    expect(generateLevel(7).tubes).toEqual(generateLevel(7).tubes);
  });
});
