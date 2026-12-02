import type { Board, Piece } from "@/lib/game/engine";

/** Posición de una pieza como transform relativo a su propio tamaño (permite animar el ajuste). */
export function pieceStyle(board: Board, p: Piece, dx = 0, dy = 0, extraY = ""): React.CSSProperties {
  return {
    left: 0,
    top: 0,
    width: `${(p.w / board.width) * 100}%`,
    height: `${(p.h / board.height) * 100}%`,
    transform: `translate(calc(${(p.x / p.w) * 100}% + ${dx}px), calc(${(p.y / p.h) * 100}% + ${dy}px${extraY}))`,
  };
}

export const pieceClass = (p: Piece) => `block ${p.id === 0 ? "main" : p.h > p.w ? "tall" : ""}`;

/** Tablero de solo lectura (portada). */
export function BoardView({ board, pieces, label }: { board: Board; pieces: Piece[]; label: string }) {
  return (
    <div className="tray" role="img" aria-label={label} style={{ "--cols": board.width, "--rows": board.height } as React.CSSProperties}>
      <div className="tray-floor">
        {pieces.map((p) => (
          <div key={p.id} className={pieceClass(p)} style={{ ...pieceStyle(board, p), cursor: "default" }}>
            <span className="block-face" />
          </div>
        ))}
      </div>
      <div className="tray-lip"><span /><span /><span /></div>
    </div>
  );
}
