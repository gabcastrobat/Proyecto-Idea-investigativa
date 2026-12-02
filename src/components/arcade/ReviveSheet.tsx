"use client";
/**
 * Al perder: pregunta tipo Saber 11 de Ciencias Naturales.
 * Si la aciertas (y te quedan oportunidades), sigues jugando donde quedaste.
 * Si ya usaste tus oportunidades, la pregunta es de repaso y suma XP igual.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { QuizCard, type AnswerResult } from "@/components/QuizCard";
import { api } from "@/lib/client";
import { MAX_REVIVES } from "@/lib/progress";
import type { PublicQuestion } from "@/lib/saber/questions";

export function ReviveSheet({ runId, revivesUsed, onRevive, onEnd }: { runId: string; revivesUsed: number; onRevive: () => void; onEnd: () => void }) {
  const canRevive = revivesUsed < MAX_REVIVES;
  const [q, setQ] = useState<PublicQuestion | null>(null);
  const [res, setRes] = useState<AnswerResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<PublicQuestion>("/api/saber/question", canRevive ? { runId } : {})
      .then(setQ)
      .catch((e) => setError((e as Error).message));
  }, [runId, canRevive]);

  return (
    <div className="result" role="dialog" aria-modal="true" aria-labelledby="revive-title">
      <div className="result-card">
        <p className="eyebrow">{canRevive ? `Segunda oportunidad · ${revivesUsed + 1} de ${MAX_REVIVES}` : "Pregunta de repaso"}</p>
        <h2 id="revive-title" style={{ marginBottom: "0.4rem" }}>{canRevive ? "¡Perdiste! Responde y sigue" : "Fin de la partida"}</h2>
        <p className="muted" style={{ marginBottom: "1rem", fontSize: "var(--t-sm)" }}>
          {canRevive ? "Acierta esta pregunta de Ciencias Naturales para continuar donde quedaste." : "Ya usaste tus oportunidades. Responde para sumar XP antes de ver tu resultado."}
        </p>
        {error && <p className="error" role="alert">{error}</p>}
        {!q && !error && <p className="muted">Buscando una pregunta para ti…</p>}
        {q && <QuizCard question={q} seconds={60} onAnswered={setRes} />}
        <div className="result-actions">
          {res?.revive && <button className="btn big" onClick={onRevive}>Seguir jugando ▶</button>}
          {(res && !res.revive) || error ? <button className="btn big" onClick={onEnd}>Ver resultado</button> : null}
          {!res && !error && <button className="linkish" onClick={onEnd} style={{ justifySelf: "center" }}>Terminar sin responder</button>}
        </div>
      </div>
    </div>
  );
}

export function RunResult({
  title, score, unit, result, onAgain, againLabel = "Jugar otra vez", children,
}: {
  title: string; score: number; unit: string; result: import("@/lib/arcade-client").FinishResult | null;
  onAgain: () => void; againLabel?: string; children?: React.ReactNode;
}) {
  return (
    <div className="result" role="dialog" aria-modal="true" aria-labelledby="run-title">
      <div className="result-card">
        <p className="eyebrow">{result?.record ? "¡Nuevo récord!" : "Resultado"}</p>
        <h2 id="run-title">{title}</h2>
        <div className="result-stats">
          <div><b>{score}</b><span>{unit}</span></div>
          <div><b>{result?.best ?? "—"}</b><span>tu mejor</span></div>
          <div><b>{result ? `+${result.xpGained}` : "…"}</b><span>XP</span></div>
        </div>
        {result && (
          <div className="reward-strip">
            <span className="pill">+{result.coinsGained} 🍄 esporas</span>
            <span className="pill">Nivel {result.level}</span>
            {result.revives > 0 && <span className="pill">💚 {result.revives} {result.revives === 1 ? "pregunta acertada" : "preguntas acertadas"}</span>}
          </div>
        )}
        {result?.leveledUp && <div className="levelup">⬆ ¡Subiste al nivel {result.level}!</div>}
        {result && result.achievements.length > 0 && (
          <ul className="unlocks" aria-label="Logros desbloqueados">
            {result.achievements.map((a) => (
              <li key={a.key}><span className="ico" aria-hidden>{a.icon}</span><span><b>{a.title}</b><br />{a.description}</span></li>
            ))}
          </ul>
        )}
        {children}
        <div className="result-actions">
          <button className="btn big" onClick={onAgain} autoFocus>{againLabel}</button>
          <Link className="btn ghost" href="/arcade">Otros juegos</Link>
        </div>
      </div>
    </div>
  );
}
