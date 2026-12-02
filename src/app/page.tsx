import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { APP_NAME } from "@/lib/brand";

// Patrón pixelado 8×8 (l = lima, m = musgo).
const ART = [
  "l.m....l", ".llm..m.", "..l.ll..", "m..lmm.l", ".ll..lm.", "l.mm.l..", "..l.m.ll", "m...l..m",
].join("");

const FEATURES = [
  { ico: "🎮", title: "Tres minijuegos y un clásico", text: "Bloques, un runner de ritmo, tubos de colores y el Paso de Huarong." },
  { ico: "🔬", title: "Preguntas tipo Saber 11", text: "Si pierdes, una pregunta de Ciencias Naturales te devuelve al juego." },
  { ico: "🌱", title: "Sube de nivel cada día", text: "XP, esporas, rachas, misiones diarias, logros y ranking con tus amigos." },
];

export default async function Home() {
  if (await getCurrentUser().catch(() => null)) redirect("/inicio");
  return (
    <div className="wrap landing">
      <section className="landing-hero">
        <div className="stack">
          <p className="eyebrow">Plataforma gamificada · Saber 11</p>
          <h1>Juega. Pierde. <em>Aprende</em>. Vuelve a jugar.</h1>
          <p>{APP_NAME} convierte la preparación de Ciencias Naturales en partidas cortas: cada vez que pierdes, una pregunta tipo ICFES te da otra oportunidad.</p>
          <div className="actions">
            <Link href="/register" className="btn big">Crear cuenta gratis</Link>
            <Link href="/login" className="btn ghost big">Ya tengo cuenta</Link>
          </div>
        </div>
        <div className="pixel-art" aria-hidden>
          {[...ART].map((c, i) => <span key={i} className={c === "l" ? "l" : c === "m" ? "m" : ""} />)}
        </div>
      </section>
      <section className="features">
        {FEATURES.map((f) => (
          <div className="feat" key={f.title}>
            <span className="ico" aria-hidden>{f.ico}</span>
            <div><h3>{f.title}</h3><p>{f.text}</p></div>
          </div>
        ))}
      </section>
    </div>
  );
}
