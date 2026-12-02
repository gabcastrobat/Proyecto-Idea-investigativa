import Link from "next/link";
import { redirect } from "next/navigation";
import { GameArt } from "@/components/GameArt";
import { MissionClaim } from "@/components/MissionClaim";
import { getCurrentUser } from "@/lib/auth/session";
import { gameDate, visibleStreak } from "@/lib/game/daily";
import { missionsFor, profileFor } from "@/lib/platform/service";
import { GAME_INFO, bestLabel, levelFromXp, rankFor } from "@/lib/progress";

export const metadata = { title: "Inicio" };

export default async function Inicio() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/inicio");
  const [missions, profile] = await Promise.all([missionsFor(user.id), profileFor(user.id)]);
  const lv = levelFromXp(user.xp);
  const rank = rankFor(lv.level);
  const streak = visibleStreak(user.lastDailyDate, user.currentStreak, gameDate());
  const answered = profile.competencies.reduce((s, c) => s + c.answered, 0);
  const correct = profile.competencies.reduce((s, c) => s + c.correct, 0);
  const weakest = profile.competencies.filter((c) => c.answered).sort((a, b) => a.correct / a.answered - b.correct / b.answered)[0];

  return (
    <div className="wrap dash">
      <section className="hello full">
        <span className="avatar" aria-hidden>{user.username.slice(0, 1).toUpperCase()}</span>
        <div>
          <p className="muted" style={{ fontSize: "var(--t-sm)" }}>¡Hola, {user.username}!</p>
          <h1>{rank.icon} {rank.name}</h1>
        </div>
      </section>

      <div className="stack">
        <section className="card moss level-card" aria-label="Tu nivel">
          <div className="level-row">
            <div><p className="eyebrow">Nivel</p><b>{lv.level}</b></div>
            <p className="mono" style={{ fontSize: "var(--t-sm)" }}>{lv.current} / {lv.needed} XP</p>
          </div>
          <div className="xpbar" role="progressbar" aria-valuemin={0} aria-valuemax={lv.needed} aria-valuenow={lv.current} aria-label="Progreso al siguiente nivel">
            <span style={{ width: `${Math.max(3, lv.progress * 100)}%` }} />
          </div>
          <p style={{ fontSize: "var(--t-sm)" }}>Te faltan <b>{lv.needed - lv.current} XP</b> para el nivel {lv.level + 1}.</p>
        </section>

        <div className="stat-row">
          <div className="stat"><b>🔥 {streak}</b><span>días de racha</span></div>
          <div className="stat"><b>🍄 {user.coins}</b><span>esporas</span></div>
          <div className="stat"><b>{answered ? Math.round((correct / answered) * 100) : 0}%</b><span>acierto Saber</span></div>
        </div>
      </div>

      <section className="card" aria-labelledby="mis-title">
        <div className="section-title" style={{ marginTop: 0 }}>
          <h2 id="mis-title">Misiones de hoy</h2>
          <span className="muted" style={{ fontSize: "var(--t-xs)" }}>se renuevan cada día</span>
        </div>
        <ul className="missions">
          {missions.list.map((m) => {
            const done = m.done >= m.goal;
            return (
              <li key={m.key}>
                <Link href={m.href} className={`mission${done ? " done" : ""}`}>
                  <span className="check" aria-hidden>{done ? "✓" : ""}</span>
                  <span className="mlabel">{m.label}</span>
                  <span className="count">{m.done}/{m.goal}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div style={{ marginTop: "0.8rem" }}>
          <MissionClaim ready={missions.complete} claimed={missions.claimed} xp={missions.reward.xp} coins={missions.reward.coins} />
        </div>
      </section>

      <section className="full">
        <div className="section-title"><h2>Jugar</h2><Link href="/arcade">Ver todo →</Link></div>
        <div className="game-grid">
          {profile.games.map((g) => (
            <Link key={g.game} href={GAME_INFO[g.game].href} className="game-card">
              <GameArt kind={g.game} />
              <span className="best">{bestLabel(g.game, g.best)}</span>
              <h3>{GAME_INFO[g.game].title}</h3>
            </Link>
          ))}
          <Link href="/levels" className="game-card feature">
            <GameArt kind="huarong" />
            <span className="best">Clásico</span>
            <h3>Paso de Huarong</h3>
          </Link>
        </div>
      </section>

      <section className="card lime full">
        <p className="eyebrow">Reto Saber 11 · Ciencias Naturales</p>
        <h2 style={{ marginTop: "0.3rem" }}>{weakest ? `Refuerza: ${weakest.label}` : "Haz tu diagnóstico inicial"}</h2>
        <p style={{ marginTop: "0.3rem", fontSize: "var(--t-sm)" }}>
          {weakest
            ? `Es tu competencia con menor acierto (${Math.round((weakest.correct / weakest.answered) * 100)} %). Las preguntas se ajustan a tu nivel.`
            : "Responde una ronda de 5 preguntas y la plataforma detectará qué competencias necesitas reforzar."}
        </p>
        <Link href="/saber" className="btn moss" style={{ marginTop: "0.9rem" }}>Empezar ronda</Link>
      </section>
    </div>
  );
}
