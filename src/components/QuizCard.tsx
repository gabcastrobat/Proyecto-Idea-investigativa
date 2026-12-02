"use client";
/**
 * Tarjeta de pregunta tipo Saber 11. La respuesta correcta la decide el servidor,
 * así que el navegador nunca la conoce antes de responder.
 */
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import type { RewardSummary } from "@/lib/platform/service";
import type { PublicQuestion } from "@/lib/saber/questions";
import { playCorrect, playWrong, vibrate } from "@/lib/sound";

export interface AnswerResult extends RewardSummary {
  correct: boolean;
  answer: number;
  explanation: string;
  revive: boolean;
}

const LETTERS = ["A", "B", "C", "D"];

export function QuizCard({ question, seconds, onAnswered }: { question: PublicQuestion; seconds?: number; onAnswered: (r: AnswerResult) => void }) {
  const [choice, setChoice] = useState<number | null>(null);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(seconds ?? 0);
  const headRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    setChoice(null); setResult(null); setError(null); setLeft(seconds ?? 0);
    headRef.current?.focus();
  }, [question.serveId, seconds]);

  async function answer(i: number) {
    if (busy || result) return;
    setBusy(true);
    setChoice(i);
    try {
      const r = await api<AnswerResult>("/api/saber/answer", { serveId: question.serveId, choice: i });
      setResult(r);
      if (r.correct) { playCorrect(); vibrate(30); } else { playWrong(); vibrate([60, 40, 60]); }
      onAnswered(r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Temporizador opcional: si se acaba, se envía -1 y el servidor lo cuenta como incorrecta.
  useEffect(() => {
    if (!seconds || result || busy) return;
    if (left <= 0) {
      void answer(-1);
      return;
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, seconds, result, busy]);

  return (
    <div className="quiz">
      <div className="quiz-tags">
        <span className="tag">{question.componentLabel}</span>
        <span className="tag outline">{question.competencyLabel}</span>
        <span className="tag outline" aria-label={`Dificultad ${question.difficulty} de 3`}>{"●".repeat(question.difficulty)}{"○".repeat(3 - question.difficulty)}</span>
      </div>
      {!!seconds && !result && (
        <div className={`timer${left <= 10 ? " low" : ""}`} role="timer" aria-label={`${left} segundos`}>
          <span style={{ width: `${(left / seconds) * 100}%` }} />
        </div>
      )}
      {question.context && <p className="quiz-context">{question.context}</p>}
      <p className="quiz-stem" ref={headRef} tabIndex={-1}>{question.stem}</p>
      <ul className="options">
        {question.options.map((o, i) => {
          const cls = result ? (i === result.answer ? " correct" : i === choice ? " wrong" : "") : "";
          return (
            <li key={i}>
              <button className={`option${cls}`} disabled={!!result || busy} onClick={() => void answer(i)} aria-pressed={choice === i}>
                <span className="letter">{LETTERS[i]}</span>
                <span>{o}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {error && <p className="error" role="alert">{error}</p>}
      {result && (
        <div className={`feedback ${result.correct ? "ok" : "bad"}`} role="status">
          <b>{result.correct ? "¡Correcto!" : choice === -1 ? "Se acabó el tiempo" : `Era la ${LETTERS[result.answer]}`}</b>
          {result.explanation}
          <div className="reward-strip">
            <span className="pill">+{result.xpGained} XP</span>
            {result.coinsGained > 0 && <span className="pill">+{result.coinsGained} 🍄</span>}
          </div>
        </div>
      )}
    </div>
  );
}
