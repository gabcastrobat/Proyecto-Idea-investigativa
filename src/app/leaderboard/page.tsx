import Link from "next/link";
import { redirect } from "next/navigation";
import { FriendsPanel } from "@/components/FriendsPanel";
import { getCurrentUser } from "@/lib/auth/session";
import { dailyLevel, gameDate } from "@/lib/game/daily";
import { GAME_INFO, type GameKey, levelFromXp } from "@/lib/progress";
import { arcadeLeaderboard, dailyLeaderboard, friendsOf, leaderboard, xpLeaderboard } from "@/lib/queries";

export const metadata = { title: "Ranking" };

const TABS = [
  { key: "xp", label: "Nivel" },
  { key: "friends", label: "Amigos" },
  { key: "bloques", label: "Bloques" },
  { key: "pulso", label: "Pulso" },
  { key: "tubos", label: "Tubos" },
  { key: "huarong", label: "Huarong" },
  { key: "daily", label: "Desafío de hoy" },
] as const;

const fmt = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

interface Row { userId: number; username: string; sub: string; val: string }

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/leaderboard");
  const { tab: rawTab } = await searchParams;
  const tab = TABS.some((t) => t.key === rawTab) ? rawTab! : "xp";
  const friends = await friendsOf(user.id);

  let rows: Row[] = [];
  let empty = "Aún no hay resultados.";
  if (tab === "xp" || tab === "friends") {
    const data = await xpLeaderboard(tab === "friends" ? [user.id, ...friends.map((f) => f.id)] : undefined);
    rows = data.map((r) => ({ userId: r.userId, username: r.username, sub: `Nivel ${levelFromXp(r.xp).level}`, val: `${r.xp} XP` }));
    if (tab === "friends" && friends.length === 0) empty = "Agrega amigos en el panel para competir con ellos.";
  } else if (tab === "huarong") {
    const data = await leaderboard();
    rows = data.map((r) => ({ userId: r.userId, username: r.username, sub: `${r.levels} niveles · ${r.score} pts`, val: `${r.stars} ★` }));
  } else if (tab === "daily") {
    const today = gameDate();
    const data = await dailyLeaderboard(today);
    rows = data.map((r) => ({ userId: r.userId, username: r.username, sub: `${r.moves} mov · ${fmt(r.timeMs)}`, val: `${r.score}` }));
    empty = `Nadie ha resuelto el desafío de hoy (${dailyLevel(today).name}).`;
  } else {
    const g = tab as GameKey;
    const data = await arcadeLeaderboard(g);
    rows = data.map((r) => ({ userId: r.userId, username: r.username, sub: GAME_INFO[g].title, val: g === "tubos" ? `Nv ${r.best}` : `${r.best} ${GAME_INFO[g].unit}` }));
  }

  return (
    <div className="wrap">
      <div className="page-head"><div><p className="eyebrow">Compite</p><h1>Ranking</h1></div></div>
      <div className="two-col">
        <section>
          <nav className="tabs" aria-label="Tipo de clasificación">
            {TABS.map((t) => (
              <Link key={t.key} href={`/leaderboard?tab=${t.key}`} aria-current={tab === t.key ? "page" : undefined} scroll={false}>{t.label}</Link>
            ))}
          </nav>
          {rows.length === 0 ? (
            <p className="muted">{empty} <Link href="/arcade" className="lime">¡Juega y aparece aquí!</Link></p>
          ) : (
            <ol className="rank-list">
              {rows.map((r, i) => (
                <li key={r.userId} className={`rank-row${r.userId === user.id ? " me" : ""}`}>
                  <span className="n">{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
                  <span className="who"><b>{r.username}{r.userId === user.id && " (tú)"}</b><span>{r.sub}</span></span>
                  <span className="val">{r.val}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <FriendsPanel friends={friends} />
      </div>
    </div>
  );
}
