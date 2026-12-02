import { describe, expect, it } from "vitest";
import { type Board, IllegalMoveError, type Piece, applyMove, isSolved, legalMoves, maxSteps, replay, validateLayout } from "@/lib/game/engine";

const board: Board = { width: 4, height: 5, goal: { x: 1, y: 3 } };

// Tablero pequeño de prueba:
//  y0  1 0 0 .
//  y1  1 0 0 .
//  y2  . 2 . .
//  y3  . . . .
//  y4  . . . .
const start: Piece[] = [
  { id: 0, w: 2, h: 2, x: 1, y: 0 },
  { id: 1, w: 1, h: 2, x: 0, y: 0 },
  { id: 2, w: 1, h: 1, x: 1, y: 2 },
];

describe("movimientos legales", () => {
  it("calcula cuánto puede deslizarse cada pieza", () => {
    expect(maxSteps(board, start, 0, "R")).toBe(1);
    expect(maxSteps(board, start, 0, "L")).toBe(0); // la pieza 1 bloquea
    expect(maxSteps(board, start, 0, "D")).toBe(0); // la pieza 2 bloquea
    expect(maxSteps(board, start, 0, "U")).toBe(0); // borde
    expect(maxSteps(board, start, 2, "D")).toBe(2);
    expect(maxSteps(board, start, 1, "D")).toBe(3);
  });

  it("aplica un movimiento de varias casillas como uno solo sin mutar el estado", () => {
    const next = applyMove(board, start, { piece: 1, dir: "D", steps: 3 });
    expect(next.find((p) => p.id === 1)).toMatchObject({ x: 0, y: 3 });
    expect(start.find((p) => p.id === 1)).toMatchObject({ x: 0, y: 0 });
  });

  it("legalMoves solo incluye movimientos aplicables", () => {
    for (const m of legalMoves(board, start)) expect(() => applyMove(board, start, m)).not.toThrow();
  });
});

describe("movimientos ilegales", () => {
  const illegal: [string, Parameters<typeof applyMove>[2]][] = [
    ["salirse del tablero", { piece: 0, dir: "U", steps: 1 }],
    ["chocar con otra pieza", { piece: 0, dir: "L", steps: 1 }],
    ["atravesar una pieza", { piece: 1, dir: "R", steps: 3 }],
    ["avanzar más de lo posible", { piece: 2, dir: "D", steps: 3 }],
    ["cero casillas", { piece: 2, dir: "D", steps: 0 }],
    ["casillas negativas", { piece: 2, dir: "D", steps: -1 }],
    ["casillas no enteras", { piece: 2, dir: "D", steps: 1.5 }],
    ["pieza inexistente", { piece: 99, dir: "D", steps: 1 }],
    ["dirección inválida", { piece: 2, dir: "X" as never, steps: 1 }],
  ];
  it.each(illegal)("rechaza %s", (_, move) => {
    expect(() => applyMove(board, start, move)).toThrow(IllegalMoveError);
  });

  it("detecta niveles mal formados", () => {
    expect(() => validateLayout(board, [...start, { id: 3, w: 1, h: 1, x: 1, y: 1 }])).toThrow(); // solape
    expect(() => validateLayout(board, [{ id: 0, w: 2, h: 2, x: 3, y: 0 }])).toThrow(); // fuera
    expect(() => validateLayout(board, [{ id: 1, w: 1, h: 1, x: 0, y: 0 }])).toThrow(); // sin pieza 0
  });
});

describe("victoria y replay", () => {
  it("detecta la victoria solo cuando la pieza principal está en la meta", () => {
    expect(isSolved(board, start)).toBe(false);
    const won = [{ id: 0, w: 2, h: 2, x: 1, y: 3 }];
    expect(isSolved(board, won)).toBe(true);
    expect(isSolved(board, [{ id: 0, w: 2, h: 2, x: 0, y: 3 }])).toBe(false);
  });

  it("reproduce una partida con deshacer y cuenta solo el camino final", () => {
    const r = replay(board, start, [
      { piece: 2, dir: "D", steps: 2 },
      "UNDO",
      { piece: 2, dir: "R", steps: 2 },
      { piece: 0, dir: "D", steps: 3 },
    ]);
    expect(r.solved).toBe(true);
    expect(r.path).toHaveLength(2);
    expect(r.undoCount).toBe(1);
  });

  it("no acepta jugadas después de ganar ni deshacer sin historial", () => {
    expect(() => replay(board, start, ["UNDO"])).toThrow(IllegalMoveError);
    expect(() =>
      replay(board, start, [
        { piece: 2, dir: "R", steps: 2 },
        { piece: 0, dir: "D", steps: 3 },
        { piece: 2, dir: "L", steps: 1 },
      ]),
    ).toThrow(IllegalMoveError);
  });

  it("una partida que no llega a la meta no cuenta como victoria", () => {
    expect(replay(board, start, [{ piece: 2, dir: "R", steps: 2 }]).solved).toBe(false);
  });
});
