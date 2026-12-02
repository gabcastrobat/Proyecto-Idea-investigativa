import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { ACHIEVEMENTS } from "@/lib/game/achievements";
import { achievementsFor } from "@/lib/queries";

export const metadata = { title: "Logros" };

const GROUPS = [
  { key: "saber", label: "Saber 11" },
  { key: "arcade", label: "Arcade y nivel" },
  { key: "huarong", label: "Paso de Huarong" },
] as const;

export default async function AchievementsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/achievements");
  const got = new Map((await achievementsFor(user.id)).map((a) => [a.key, a.unlockedAt]));
  return (
    <div className="wrap">
      <div className="page-head">
        <div>
          <Link href="/perfil" className="back">← Perfil</Link>
          <h1>Logros</h1>
          <p className="muted">{got.size} de {ACHIEVEMENTS.length} desbloqueados. Muchos regalan pistas y esporas.</p>
        </div>
      </div>
      {GROUPS.map((g) => (
        <section key={g.key} style={{ marginBottom: "1.5rem" }}>
          <div className="section-title"><h2>{g.label}</h2></div>
          <div className="ach-grid">
            {ACHIEVEMENTS.filter((a) => (a.group ?? "huarong") === g.key).map((a) => {
              const when = got.get(a.key);
              const prize = [a.rewardHints > 0 && `${a.rewardHints} 💡`, a.rewardCoins && `${a.rewardCoins} 🍄`].filter(Boolean).join(" + ");
              return (
                <div key={a.key} className={`ach ${when ? "got" : "locked"}`}>
                  <span className="ico" aria-hidden>{a.icon}</span>
                  <div>
                    <h3>{a.title}</h3>
                    <p>{a.description}</p>
                    <p>
                      {when ? `Obtenido el ${when.toLocaleDateString("es-CO", { timeZone: "America/Bogota" })}` : "Bloqueado"}
                      {prize && `. Premio: ${prize}`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
