import Link from "next/link";
import { redirect } from "next/navigation";
import { BuyHint } from "@/components/BuyHint";
import { CompetencyBars } from "@/components/CompetencyBars";
import { LogoutButton } from "@/components/LogoutButton";
import { getCurrentUser } from "@/lib/auth/session";
import { ACHIEVEMENTS } from "@/lib/game/achievements";
import { profileFor } from "@/lib/platform/service";
import { GAME_INFO, HINT_PRICE, bestLabel, levelFromXp, rankFor } from "@/lib/progress";
import { achievementsFor } from "@/lib/queries";

export const metadata = { title: "Perfil" };

export default async function PerfilPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/perfil");
  const [profile, got] = await Promise.all([profileFor(user.id), achievementsFor(user.id)]);
  const lv = levelFromXp(user.xp);
  const rank = rankFor(lv.level);
  const gotKeys = new Set(got.map((a) => a.key));
  const recent = ACHIEVEMENTS.filter((a) => gotKeys.has(a.key)).slice(-4);

  return (
    <div className="wrap dash">
      <section className="hello full">
        <span className="avatar" aria-hidden>{user.username.slice(0, 1).toUpperCase()}</span>
        <div>
          <h1>{user.username}</h1>
          <p className="muted">{rank.icon} {rank.name} · Nivel {lv.level} · {user.xp} XP</p>
        </div>
      </section>

      <div className="stack">
        <section className="card moss level-card">
          <div className="level-row">
            <div><p className="eyebrow">Nivel {lv.level}</p><b>{lv.current}<span style={{ fontSize: "var(--t-md)" }}> / {lv.needed} XP</span></b></div>
          </div>
          <div className="xpbar"><span style={{ width: `${Math.max(3, lv.progress * 100)}%` }} /></div>
        </section>

        <section className="card stack">
          <h2>Inventario</h2>
          <div className="stat-row">
            <div className="stat"><b>🍄 {user.coins}</b><span>esporas</span></div>
            <div className="stat"><b>💡 {user.hintTokens}</b><span>pistas Huarong</span></div>
            <div className="stat"><b>🔥 {user.longestStreak}</b><span>mejor racha</span></div>
          </div>
          <div className="shop">
            <div>
              <b>Pista para Paso de Huarong</b>
              <p className="muted" style={{ fontSize: "var(--t-sm)" }}>Te muestra el siguiente movimiento óptimo.</p>
            </div>
            <BuyHint price={HINT_PRICE} coins={user.coins} />
          </div>
        </section>

        <section className="card stack">
          <h2>Récords arcade</h2>
          <ul className="missions">
            {profile.games.map((g) => (
              <li key={g.game}>
                <Link href={GAME_INFO[g.game].href} className="mission">
                  <span className="check" aria-hidden>▶</span>
                  <span className="mlabel">{GAME_INFO[g.game].title}</span>
                  <span className="count">{g.best ? bestLabel(g.game, g.best).replace("Récord: ", "") : "—"} · {g.plays} partidas</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="stack">
        <section className="card stack">
          <h2>Competencias Saber 11</h2>
          <CompetencyBars items={profile.competencies} />
          <Link href="/saber" className="btn moss small" style={{ justifySelf: "start" }}>Practicar ahora</Link>
        </section>

        <section className="card stack">
          <div className="section-title" style={{ margin: 0 }}>
            <h2>Logros</h2>
            <Link href="/achievements">{gotKeys.size}/{ACHIEVEMENTS.length} · ver todos →</Link>
          </div>
          {recent.length === 0 ? (
            <p className="muted">Aún no tienes logros. ¡Juega una partida o responde una pregunta!</p>
          ) : (
            <div className="ach-grid" style={{ gridTemplateColumns: "1fr" }}>
              {recent.map((a) => (
                <div key={a.key} className="ach got"><span className="ico" aria-hidden>{a.icon}</span><div><h3>{a.title}</h3><p>{a.description}</p></div></div>
              ))}
            </div>
          )}
        </section>

        <section className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span className="muted">¿Terminaste por hoy?</span>
          <LogoutButton />
        </section>
      </div>
    </div>
  );
}
