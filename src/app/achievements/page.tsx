import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { ACHIEVEMENTS } from "@/lib/game/achievements";
import { achievementsFor } from "@/lib/queries";

export const metadata = { title: "Logros — Paso de Huarong" };

export default async function AchievementsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/achievements");
  const got = new Map((await achievementsFor(user.id)).map((a) => [a.key, a.unlockedAt]));
  return (
    <div className="wrap">
      <div className="page-head">
        <div>
          <h1>Logros</h1>
          <p className="muted">{got.size} de {ACHIEVEMENTS.length} desbloqueados. Muchos regalan pistas.</p>
        </div>
      </div>
      <div className="ach-grid">
        {ACHIEVEMENTS.map((a) => {
          const when = got.get(a.key);
          return (
            <div key={a.key} className={`ach ${when ? "got" : "locked"}`}>
              <span className="ico" aria-hidden>{a.icon}</span>
              <div>
                <h3>{a.title}</h3>
                <p>{a.description}</p>
                <p>
                  {when ? `Obtenido el ${when.toLocaleDateString("es-CO", { timeZone: "America/Bogota" })}` : "Bloqueado"}
                  {a.rewardHints > 0 && `. Premio: ${a.rewardHints} 💡`}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
