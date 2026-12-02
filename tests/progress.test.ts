import { describe, expect, it } from "vitest";
import { platformAchievements } from "@/lib/game/achievements";
import { arcadeReward, levelFromXp, maxPlausibleScore, rankFor, xpForLevel } from "@/lib/progress";
import { COMPETENCIES, COMPONENTS, QUESTIONS, pickQuestion } from "@/lib/saber/questions";

describe("niveles y recompensas", () => {
  it("convierte XP en nivel con progreso parcial", () => {
    expect(levelFromXp(0)).toMatchObject({ level: 1, current: 0, needed: 100 });
    expect(levelFromXp(99).level).toBe(1);
    expect(levelFromXp(100).level).toBe(2);
    expect(levelFromXp(xpForLevel(5) + 10)).toMatchObject({ level: 5, current: 10 });
    expect(rankFor(1).name).toBe("Espora");
    expect(rankFor(20).name).toBe("Guardián del Bosque");
  });

  it("las recompensas arcade tienen tope", () => {
    expect(arcadeReward("bloques", 0).xp).toBe(5);
    expect(arcadeReward("bloques", 1_000_000).xp).toBe(125);
    expect(arcadeReward("tubos", 1, { level: 1, won: false }).xp).toBe(5);
    expect(arcadeReward("tubos", 3, { level: 3, won: true }).xp).toBe(31);
  });

  it("rechaza puntajes imposibles para el tiempo jugado", () => {
    expect(maxPlausibleScore("pulso", 10)).toBeLessThan(400);
    expect(maxPlausibleScore("bloques", 60)).toBeGreaterThan(3000);
  });
});

describe("banco de preguntas Saber 11", () => {
  it("cada pregunta es válida y única", () => {
    const ids = new Set<string>();
    for (const q of QUESTIONS) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
      expect(COMPETENCIES[q.competency]).toBeDefined();
      expect(COMPONENTS[q.component]).toBeDefined();
      expect(q.explanation.length).toBeGreaterThan(20);
    }
  });

  it("cubre las 3 competencias y los 4 componentes", () => {
    for (const c of Object.keys(COMPETENCIES)) expect(QUESTIONS.filter((q) => q.competency === c).length).toBeGreaterThanOrEqual(8);
    for (const c of Object.keys(COMPONENTS)) expect(QUESTIONS.filter((q) => q.component === c).length).toBeGreaterThanOrEqual(6);
  });

  it("la selección adaptativa prioriza la competencia más débil y evita repetir", () => {
    const stats = [
      { key: "uso" as const, answered: 10, correct: 9 },
      { key: "explicacion" as const, answered: 10, correct: 8 },
      { key: "indagacion" as const, answered: 10, correct: 2 },
    ];
    const q = pickQuestion(stats, new Set(), () => 0.1);
    expect(q.competency).toBe("indagacion");
    const recent = new Set(QUESTIONS.slice(0, 20).map((x) => x.id));
    for (let i = 0; i < 20; i++) expect(recent.has(pickQuestion([], recent).id)).toBe(false);
  });

  it("los principiantes reciben preguntas básicas", () => {
    for (let i = 0; i < 10; i++) expect(pickQuestion([], new Set()).difficulty).toBe(1);
  });
});

describe("logros de plataforma", () => {
  it("se desbloquean con el progreso", () => {
    const got = platformAchievements({
      correctTotal: 12, correctByCompetency: { uso: 4, explicacion: 4, indagacion: 4 }, revivesUsed: 1,
      gamesPlayed: new Set(["bloques", "pulso", "tubos"]), bestScores: { bloques: 1600, pulso: 100, tubos: 10 }, level: 5,
    });
    expect(got).toEqual(expect.arrayContaining(["saber_first", "saber_10", "saber_all_comp", "revive_first", "explorer", "bloques_1500", "tubos_10", "level_5"]));
    expect(got).not.toContain("pulso_300");
    expect(got).not.toContain("saber_50");
  });
});
