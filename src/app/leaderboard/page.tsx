import Link from "next/link";
import { redirect } from "next/navigation";
import { FriendsPanel } from "@/components/FriendsPanel";
import { getCurrentUser } from "@/lib/auth/session";
import { dailyLevel, gameDate } from "@/lib/game/daily";
import { dailyLeaderboard, friendsOf, leaderboard } from "@/lib/queries";

export const metadata = { title: "Clasificación — Paso de Huarong" };

const TABS = [
  { key: "global", label: "Global" },
  { key: "friends", label: "Amigos" },
  { key: "daily", label: "Desafío de hoy" },
] as const;

const fmt = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/leaderboard");
  const { tab: rawTab } = await searchParams;
  const tab = TABS.some((t) => t.key === rawTab) ? rawTab! : "global";
  const friends = await friendsOf(user.id);

  let table: React.ReactNode;
  if (tab === "daily") {
    const today = gameDate();
    const rows = await dailyLeaderboard(today);
    table = rows.length === 0 ? (
      <p className="muted">Nadie ha resuelto el desafío de hoy ({dailyLevel(today).name}). <Link href="/daily">Sé el primero</Link>.</p>
    ) : (
      <table className="rank">
        <thead><tr><th>#</th><th>Jugador</th><th>Puntos</th><th>Movimientos</th><th>Tiempo</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.userId} className={r.userId === user.id ? "me" : undefined}>
              <td className="n">{i + 1}</td><td>{r.username}</td><td>{r.score}</td><td>{r.moves}</td><td>{fmt(r.timeMs)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  } else {
    const rows = await leaderboard(tab === "friends" ? [user.id, ...friends.map((f) => f.id)] : undefined);
    table = rows.length === 0 ? (
      <p className="muted">Aún no hay resultados. <Link href="/levels">Resuelve un nivel</Link> para aparecer aquí.</p>
    ) : (
      <table className="rank">
        <thead><tr><th>#</th><th>Jugador</th><th>Estrellas</th><th>Puntos</th><th>Niveles</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.userId} className={r.userId === user.id ? "me" : undefined}>
              <td className="n">{i + 1}</td><td>{r.username}</td><td>{r.stars} ★</td><td>{r.score}</td><td>{r.levels}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <div className="wrap">
      <div className="page-head"><h1>Clasificación</h1></div>
      <div className="two-col">
        <section>
          <nav className="tabs" aria-label="Tipo de clasificación">
            {TABS.map((t) => (
              <Link key={t.key} href={`/leaderboard?tab=${t.key}`} aria-current={tab === t.key ? "page" : undefined}>{t.label}</Link>
            ))}
          </nav>
          {table}
        </section>
        <FriendsPanel friends={friends} />
      </div>
    </div>
  );
}
