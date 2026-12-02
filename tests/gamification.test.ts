import { describe, expect, it } from "vitest";
import { earnedAchievements, type ProgressSnapshot } from "@/lib/game/achievements";
import { addDays, dailyLevel, gameDate, nextStreak, visibleStreak } from "@/lib/game/daily";
import { LEVELS } from "@/lib/game/levels";
import { scoreFor, starsFor } from "@/lib/game/scoring";

describe("estrellas y puntaje", () => {
  it("3 estrellas solo con la solución óptima y sin pistas", () => {
    expect(starsFor({ moves: 10, optimal: 10, seconds: 20, hintsUsed: 0 })).toBe(3);
    expect(starsFor({ moves: 10, optimal: 10, seconds: 20, hintsUsed: 1 })).toBe(2);
    expect(starsFor({ moves: 15, optimal: 10, seconds: 20, hintsUsed: 0 })).toBe(2);
    expect(starsFor({ moves: 16, optimal: 10, seconds: 20, hintsUsed: 0 })).toBe(1);
  });

  it("más movimientos, más tiempo o pistas bajan el puntaje", () => {
    const base = { moves: 10, optimal: 10, seconds: 20, hintsUsed: 0 };
    expect(scoreFor(base)).toBe(1700);
    expect(scoreFor({ ...base, moves: 20 })).toBeLessThan(scoreFor(base));
    expect(scoreFor({ ...base, seconds: 120 })).toBeLessThan(scoreFor(base));
    expect(scoreFor({ ...base, hintsUsed: 2 })).toBeLessThan(scoreFor(base));
    expect(scoreFor({ moves: 999, optimal: 1, seconds: 9999, hintsUsed: 50 })).toBe(50);
  });
});

describe("desafío diario y rachas", () => {
  it("usa la fecha de Colombia", () => {
    // 2026-12-02 03:00 UTC = 2026-12-01 22:00 en Bogotá
    expect(gameDate(new Date("2026-12-02T03:00:00Z"))).toBe("2026-12-01");
  });

  it("el tablero diario es el mismo todo el día y cambia al siguiente", () => {
    expect(dailyLevel("2026-12-01").id).toBe(dailyLevel("2026-12-01").id);
    expect(dailyLevel("2026-12-01").id).not.toBe(dailyLevel("2026-12-02").id);
  });

  it("la racha sube con días consecutivos y se reinicia si saltas uno", () => {
    expect(nextStreak(null, 0, "2026-12-01")).toBe(1);
    expect(nextStreak("2026-11-30", 4, "2026-12-01")).toBe(5);
    expect(nextStreak("2026-12-01", 5, "2026-12-01")).toBe(5);
    expect(nextStreak("2026-11-28", 9, "2026-12-01")).toBe(1);
    expect(visibleStreak("2026-11-28", 9, "2026-12-01")).toBe(0);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("logros", () => {
  const snap = (over: Partial<ProgressSnapshot["run"]>, levels: [number, number, boolean][] = [[1, 3, true]]): ProgressSnapshot => ({
    levels: new Map(levels.map(([id, stars, nh]) => [id, { stars, solvedWithoutHints: nh }])),
    run: { levelId: 1, daily: false, stars: 3, undoCount: 0, seconds: 60, optimal: 1, category: "tutorial", ...over },
    streak: 0,
    dailyCount: 0,
  });

  it("primer nivel y perfeccionista", () => {
    const got = earnedAchievements(snap({}));
    expect(got).toContain("first_win");
    expect(got).toContain("perfect");
    expect(got).not.toContain("no_undo"); // el tutorial no cuenta
  });

  it("sin deshacer y velocista fuera del tutorial", () => {
    const got = earnedAchievements(snap({ category: "novato", seconds: 20, optimal: 12 }));
    expect(got).toContain("no_undo");
    expect(got).toContain("speedster");
  });

  it("categoría completa solo cuando están todos sus niveles", () => {
    const novato = LEVELS.filter((l) => l.category === "novato").map((l) => l.id);
    expect(earnedAchievements(snap({}, novato.slice(1).map((id) => [id, 1, false])))).not.toContain("cat_novato");
    expect(earnedAchievements(snap({}, novato.map((id) => [id, 1, false])))).toContain("cat_novato");
  });
});
