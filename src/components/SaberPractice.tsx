"use client";
/** Ronda de práctica: 5 preguntas adaptativas seguidas, con resumen y recompensas. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { type AnswerResult, QuizCard } from "@/components/QuizCard";
import { api } from "@/lib/client";
import { confetti } from "@/lib/confetti";
import type { PublicQuestion } from "@/lib/saber/questions";
import { playWin } from "@/lib/sound";

const ROUND = 5;

export function SaberPractice() {
  const router = useRouter();
  const [phase, setPhase] = useState<"intro" | "question" | "summary">("intro");
  const [q, setQ] = useState<PublicQuestion | null>(null);
  const [answers, setAnswers] = useState<(AnswerResult & { comp: string })[]>([]);
  const [current, setCurrent] = useState<AnswerResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const next = useCallback(async () => {
    setError(null);
    setCurrent(null);
    setQ(null);
    try {
      setQ(await api<PublicQuestion>("/api/saber/question", {}));
      setPhase("question");
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  const start = () => { setAnswers([]); void next(); };

  const onAnswered = (r: AnswerResult) => {
    setCurrent(r);
    setAnswers((a) => [...a, { ...r, comp: q!.competencyLabel }]);
  };

  const finish = () => {
    setPhase("summary");
    if (answers.filter((a) => a.correct).length >= 4) { playWin(); confetti(); }
    router.refresh();
  };

  if (phase === "intro") {
    return (
      <div className="card stack">
        <p className="eyebrow">Ronda de {ROUND} preguntas</p>
        <h2>Ciencias Naturales tipo Saber 11</h2>
        <p className="muted">Cada respuesta correcta da <b className="lime">+15 XP</b> y <b className="lime">+5 🍄</b>. Las preguntas se eligen según tu nivel y la competencia que más necesitas practicar.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn big wide" onClick={start}>Comenzar</button>
      </div>
    );
  }

  if (phase === "summary") {
    const ok = answers.filter((a) => a.correct).length;
    const xp = answers.reduce((s, a) => s + a.xpGained, 0);
    const coins = answers.reduce((s, a) => s + a.coinsGained, 0);
    const last = answers[answers.length - 1];
    const achievements = answers.flatMap((a) => a.achievements);
    return (
      <div className="card stack">
        <p className="eyebrow">Resumen de la ronda</p>
        <h2>{ok === ROUND ? "¡Ronda perfecta!" : ok >= 3 ? "¡Buen trabajo!" : "Sigue practicando"}</h2>
        <div className="result-stats">
          <div><b>{ok}/{ROUND}</b><span>correctas</span></div>
          <div><b>+{xp}</b><span>XP</span></div>
          <div><b>+{coins}</b><span>esporas</span></div>
        </div>
        {answers.some((a) => a.leveledUp) && <div className="levelup">⬆ ¡Subiste al nivel {last.level}!</div>}
        {achievements.length > 0 && (
          <ul className="unlocks">
            {achievements.map((a) => <li key={a.key}><span className="ico" aria-hidden>{a.icon}</span><span><b>{a.title}</b><br />{a.description}</span></li>)}
          </ul>
        )}
        <div className="quiz-progress" aria-hidden>{answers.map((a, i) => <span key={i} className={a.correct ? "ok" : "bad"} />)}</div>
        <div className="result-actions">
          <button className="btn big" onClick={start}>Otra ronda</button>
          <Link className="btn ghost" href="/arcade">Ir a jugar</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card stack">
      <div className="quiz-progress" aria-label={`Pregunta ${answers.length + (current ? 0 : 1)} de ${ROUND}`}>
        {Array.from({ length: ROUND }, (_, i) => (
          <span key={i} className={i < answers.length ? (answers[i].correct ? "ok" : "bad") : i === answers.length ? "cur" : ""} />
        ))}
      </div>
      {error && <p className="error" role="alert">{error} <button className="linkish" onClick={() => void next()}>Reintentar</button></p>}
      {!q && !error && <p className="muted">Cargando pregunta…</p>}
      {q && <QuizCard question={q} onAnswered={onAnswered} />}
      {current && (
        <button className="btn big wide" onClick={() => (answers.length >= ROUND ? finish() : void next())} autoFocus>
          {answers.length >= ROUND ? "Ver resumen" : "Siguiente pregunta →"}
        </button>
      )}
    </div>
  );
}
