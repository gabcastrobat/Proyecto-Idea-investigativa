/** Barras de acierto por competencia o componente (diagnóstico del estudiante). */
export function CompetencyBars({ items }: { items: { key: string; label: string; answered: number; correct: number }[] }) {
  return (
    <div className="comp-list">
      {items.map((c) => {
        const pct = c.answered ? Math.round((c.correct / c.answered) * 100) : 0;
        return (
          <div className="comp" key={c.key}>
            <div className="comp-head">
              <span>{c.label}</span>
              <span><b>{c.answered ? `${pct} %` : "—"}</b> <span className="muted">({c.correct}/{c.answered})</span></span>
            </div>
            <div className={`meterbar${pct >= 70 ? " hi" : ""}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={c.label}>
              <span style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
