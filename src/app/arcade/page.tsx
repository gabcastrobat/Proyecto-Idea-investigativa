import Link from "next/link";
import { redirect } from "next/navigation";
import { GameArt } from "@/components/GameArt";
import { getCurrentUser } from "@/lib/auth/session";
import { LEVELS } from "@/lib/game/levels";
import { profileFor } from "@/lib/platform/service";
import { GAME_INFO, MAX_REVIVES, bestLabel } from "@/lib/progress";
import { progressFor } from "@/lib/queries";

export const metadata = { title: "Juegos" };

export default async function ArcadePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/arcade");
  const [profile, progress] = await Promise.all([profileFor(user.id), progressFor(user.id)]);
  const stars = progress.reduce((s, p) => s + p.stars, 0);

  return (
    <div className="wrap">
      <div className="page-head">
        <div>
          <p className="eyebrow">Arcade</p>
          <h1>Elige tu juego</h1>
          <p className="muted" style={{ marginTop: "0.3rem" }}>
            Si pierdes, una pregunta de Ciencias Naturales te da otra vida (hasta {MAX_REVIVES} por partida).
          </p>
        </div>
      </div>
      <div className="game-grid">
        {profile.games.map((g) => {
          const info = GAME_INFO[g.game];
          return (
            <Link key={g.game} href={info.href} className="game-card">
              <GameArt kind={g.game} />
              <span className="best">{bestLabel(g.game, g.best)}</span>
              <h3>{info.title}</h3>
              <p>{info.tagline}</p>
            </Link>
          );
        })}
        <Link href="/levels" className="game-card feature">
          <GameArt kind="huarong" />
          <span className="best">{stars} / {LEVELS.length * 3} ★</span>
          <h3>Paso de Huarong</h3>
          <p>Desliza bloques y libera la pieza lima.</p>
        </Link>
        <Link href="/saber" className="game-card wide">
          <GameArt kind="saber" />
          <span className="best">Modo práctica</span>
          <h3>Reto Saber 11</h3>
          <p>Rondas de 5 preguntas que se adaptan a tus competencias más débiles.</p>
        </Link>
      </div>
    </div>
  );
}
