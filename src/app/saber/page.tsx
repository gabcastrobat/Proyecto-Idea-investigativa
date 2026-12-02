import { redirect } from "next/navigation";
import { CompetencyBars } from "@/components/CompetencyBars";
import { SaberPractice } from "@/components/SaberPractice";
import { getCurrentUser } from "@/lib/auth/session";
import { profileFor } from "@/lib/platform/service";

export const metadata = { title: "Reto Saber 11" };

export default async function SaberPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/saber");
  const profile = await profileFor(user.id);
  return (
    <div className="wrap">
      <div className="page-head">
        <div>
          <p className="eyebrow">Ciencias Naturales</p>
          <h1>Reto Saber 11</h1>
        </div>
      </div>
      <div className="two-col">
        <SaberPractice />
        <aside className="panel stack">
          <h2>Tu diagnóstico</h2>
          <p className="muted" style={{ fontSize: "var(--t-sm)" }}>Acierto por competencia evaluada en el ICFES. Se actualiza con cada respuesta, también las de los juegos.</p>
          <CompetencyBars items={profile.competencies} />
          <h2 style={{ fontSize: "var(--t-md)", marginTop: "1.4rem" }}>Por componente</h2>
          <CompetencyBars items={profile.components} />
        </aside>
      </div>
    </div>
  );
}
