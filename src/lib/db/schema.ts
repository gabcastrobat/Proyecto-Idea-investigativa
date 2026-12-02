import { boolean, date, index, integer, pgTable, primaryKey, serial, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    username: text("username").notNull(),
    passwordHash: text("password_hash").notNull(),
    hintTokens: integer("hint_tokens").notNull().default(5),
    currentStreak: integer("current_streak").notNull().default(0),
    longestStreak: integer("longest_streak").notNull().default(0),
    lastDailyDate: date("last_daily_date"),
    /** Experiencia acumulada en toda la plataforma (define el nivel y el rango). */
    xp: integer("xp").notNull().default(0),
    /** "Esporas": moneda que se gana jugando y respondiendo; se canjea por pistas. */
    coins: integer("coins").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_username_idx").on(t.username)],
);

/** Partidas de los minijuegos arcade (bloques, pulso, tubos). El servidor mide el tiempo. */
export const arcadeRuns = pgTable(
  "arcade_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    game: text("game").notNull(),
    /** Solo para "tubos": nivel que se está jugando. */
    level: integer("level"),
    score: integer("score"),
    revives: integer("revives").notNull().default(0),
    xpEarned: integer("xp_earned").notNull().default(0),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [index("arcade_runs_user_game_idx").on(t.userId, t.game)],
);

/**
 * Registro de cada respuesta a una pregunta tipo Saber 11. Es la base del
 * diagnóstico por competencia y de los "registros log" de la metodología.
 */
export const quizAnswers = pgTable(
  "quiz_answers",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    questionId: text("question_id").notNull(),
    competency: text("competency").notNull(),
    component: text("component").notNull(),
    correct: boolean("correct").notNull(),
    /** "revive" (al perder en un juego) o "practice" (modo Saber). */
    context: text("context").notNull(),
    runId: uuid("run_id"),
    timeMs: integer("time_ms"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("quiz_answers_user_idx").on(t.userId)],
);

/** Pregunta entregada y aún sin responder: así la respuesta correcta nunca viaja al navegador antes de tiempo. */
export const quizServes = pgTable("quiz_serves", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  questionId: text("question_id").notNull(),
  runId: uuid("run_id"),
  servedAt: timestamp("served_at", { withTimezone: true }).notNull().defaultNow(),
  answeredAt: timestamp("answered_at", { withTimezone: true }),
});

/** Recompensa de misiones diarias reclamada (una por día). */
export const missionClaims = pgTable(
  "mission_claims",
  {
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.date] })],
);

/** Sesiones en base de datos: el cookie guarda un token aleatorio y aquí solo su hash SHA-256. */
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // sha256(token)
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** Freno de fuerza bruta para el login (clave = usuario o IP). */
export const authThrottle = pgTable("auth_throttle", {
  key: text("key").primaryKey(),
  failures: integer("failures").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
});

/** Cada vez que alguien abre un nivel se crea un intento; el servidor mide el tiempo desde aquí. */
export const attempts = pgTable(
  "attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    levelId: integer("level_id").notNull(),
    dailyDate: date("daily_date"),
    hintsUsed: integer("hints_used").notNull().default(0),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [index("attempts_user_idx").on(t.userId)],
);

/** Mejores marcas por usuario y nivel. */
export const levelProgress = pgTable(
  "level_progress",
  {
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    levelId: integer("level_id").notNull(),
    stars: integer("stars").notNull(),
    bestScore: integer("best_score").notNull(),
    bestMoves: integer("best_moves").notNull(),
    bestTimeMs: integer("best_time_ms").notNull(),
    solvedWithoutHints: boolean("solved_without_hints").notNull().default(false),
    timesCompleted: integer("times_completed").notNull().default(1),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.levelId] })],
);

export const dailyResults = pgTable(
  "daily_results",
  {
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    levelId: integer("level_id").notNull(),
    score: integer("score").notNull(),
    moves: integer("moves").notNull(),
    timeMs: integer("time_ms").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.date] }), index("daily_date_idx").on(t.date)],
);

export const userAchievements = pgTable(
  "user_achievements",
  {
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.key] })],
);

/** Amigos = a quién sigues (unidireccional, como en muchos juegos móviles). */
export const friendships = pgTable(
  "friendships",
  {
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    friendId: integer("friend_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.friendId] })],
);
