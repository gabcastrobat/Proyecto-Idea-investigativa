import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { dailyLevel, gameDate, visibleStreak } from "@/lib/game/daily";
import { CATEGORIES, LEVELS, isUnlocked } from "@/lib/game/levels";
import { dailyLeaderboard, progressFor } from "@/lib/queries";

export const metadata = { title: "Paso de Huarong" };

export default async function LevelsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/levels");
  const today = gameDate();
  const [progress, dailyBoard] = await Promise.all([progressFor(user.id), dailyLeaderboard(today)]);
  const byLevel = new Map(progress.map((p) => [p.levelId, p]));
  const completed = new Set(byLevel.keys());
  const totalStars = progress.reduce((s, p) => s + p.stars, 0);
  const current = LEVELS.find((l) => !completed.has(l.id) && isUnlocked(l.id, completed))?.id;
  const doneToday = dailyBoard.some((r) => r.userId === user.id);
  const streak = visibleStreak(user.lastDailyDate, user.currentStreak, today);

  return (
    <div className="wrap">
      <div className="page-head">
        <div>
          <Link href="/arcade" className="back">← Juegos</Link>
          <h1>Paso de Huarong</h1>
          <p className="muted">{completed.size} de {LEVELS.length} niveles completados, {totalStars} de {LEVELS.length * 3} estrellas</p>
        </div>
        {current && <Link className="btn" href={`/play/${current}`}>Continuar en el nivel {current}</Link>}
      </div>

      <div className="daily-strip">
        <div>
          <h2>Desafío de hoy: {dailyLevel(today).name}</h2>
          <p className="muted">
            {doneToday ? "Ya lo completaste. Puedes repetirlo para mejorar tu puntaje." : "El mismo tablero para todos. Complétalo para sumar a tu racha."}
            {" "}Racha actual: {streak} {streak === 1 ? "día" : "días"}.
          </p>
        </div>
        <Link className="btn" href="/daily">{doneToday ? "Mejorar mi marca" : "Jugar el desafío"}</Link>
      </div>

      {CATEGORIES.map((cat) => {
        const levels = LEVELS.filter((l) => l.category === cat.key);
        const done = levels.filter((l) => completed.has(l.id)).length;
        return (
          <section className="category" key={cat.key} aria-labelledby={`cat-${cat.key}`}>
            <header>
              <h2 id={`cat-${cat.key}`}>{cat.label}</h2>
              <span className="muted">{cat.blurb}. {done} de {levels.length} completados.</span>
            </header>
            <div className="tiles">
              {levels.map((l) => {
                const p = byLevel.get(l.id);
                const open = isUnlocked(l.id, completed);
                const body = (
                  <>
                    <span className="num">{l.id}</span>
                    <span className="name">{l.name}</span>
                    <span className="tstars" aria-label={p ? `${p.stars} estrellas` : open ? "Sin jugar" : "Bloqueado"}>
                      {p ? "★".repeat(p.stars) + "☆".repeat(3 - p.stars) : open ? `óptimo ${l.optimal}` : "🔒"}
                    </span>
                  </>
                );
                return open ? (
                  <Link key={l.id} href={`/play/${l.id}`} className={`tile${l.id === current ? " current" : ""}`}>{body}</Link>
                ) : (
                  <div key={l.id} className="tile locked" aria-disabled="true">{body}</div>
                );
              })}
            </div>
          </section>
        );
      })}
      <div style={{ height: "1rem" }} />
    </div>
  );
}
