/** Ilustraciones pequeñas (SVG) para las tarjetas de juego, con la paleta de la marca. */
export function GameArt({ kind }: { kind: "bloques" | "pulso" | "tubos" | "huarong" | "saber" }) {
  const L = "#d7ff44", M = "#386641", D = "#1a1a1a", W = "#f2f2f2";
  if (kind === "bloques")
    return (
      <svg className="art" viewBox="0 0 120 78" aria-hidden>
        {[[0,0,M],[1,0,M],[2,0,L],[0,1,M],[2,1,L],[3,1,L],[1,2,W],[2,2,M],[3,2,M],[4,2,M]].map(([x,y,c],i) => <rect key={i} x={30 + (x as number)*15} y={8 + (y as number)*15} width="13" height="13" rx="3" fill={c as string} />)}
        <g transform="translate(70 50) rotate(-12)"><rect width="13" height="13" rx="3" fill={L} /><rect x="15" width="13" height="13" rx="3" fill={L} /><rect y="15" width="13" height="13" rx="3" fill={L} /></g>
      </svg>
    );
  if (kind === "pulso")
    return (
      <svg className="art" viewBox="0 0 120 78" aria-hidden>
        <rect x="0" y="62" width="120" height="2" fill={L} />
        <path d="M58 62 66 48 74 62zM74 62 82 48 90 62z" fill={M} stroke={L} strokeWidth="1.2" />
        <rect x="96" y="40" width="22" height="22" fill={M} /><rect x="96" y="40" width="22" height="2.5" fill={L} />
        <g transform="translate(30 26) rotate(25)"><rect x="-9" y="-9" width="18" height="18" fill={L} /><rect x="-4" y="-4" width="8" height="8" fill={D} /></g>
        <path d="M8 52q12-26 22-26" stroke={L} strokeOpacity=".4" strokeDasharray="2 3" fill="none" />
      </svg>
    );
  if (kind === "tubos")
    return (
      <svg className="art" viewBox="0 0 120 78" aria-hidden>
        {[[L, M, W, L], [M, M, L, W], [W, L, M, M], []].map((cols, i) => (
          <g key={i} transform={`translate(${22 + i * 22} 6)`}>
            {cols.map((c, k) => <rect key={k} x="2" y={52 - k * 13} width="12" height="13" fill={c} rx={k === 0 ? 5 : 0} />)}
            <path d="M0 0v58a8 8 0 0 0 16 0V0" fill="none" stroke={W} strokeOpacity=".35" strokeWidth="1.5" />
          </g>
        ))}
      </svg>
    );
  if (kind === "huarong")
    return (
      <svg className="art" viewBox="0 0 120 78" aria-hidden>
        <rect x="34" y="2" width="52" height="74" rx="6" fill="#1f3824" />
        <rect x="38" y="6" width="10" height="20" rx="2.5" fill={M} /><rect x="72" y="6" width="10" height="20" rx="2.5" fill={M} />
        <rect x="50" y="6" width="20" height="20" rx="3" fill={L} />
        <rect x="38" y="28" width="10" height="20" rx="2.5" fill={M} /><rect x="72" y="28" width="10" height="20" rx="2.5" fill={M} />
        <rect x="50" y="28" width="20" height="9" rx="2.5" fill={M} />
        <rect x="38" y="50" width="9" height="9" rx="2" fill={M} /><rect x="73" y="50" width="9" height="9" rx="2" fill={M} />
      </svg>
    );
  return (
    <svg className="art" viewBox="0 0 120 78" aria-hidden>
      <path d="M50 6h20M53 6v20L38 60a5 5 0 0 0 4.5 7h35a5 5 0 0 0 4.5-7L67 26V6" fill="none" stroke={W} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M44 48h32l6 12a5 5 0 0 1-4.5 7h-35A5 5 0 0 1 38 60z" fill={L} />
      <circle cx="56" cy="56" r="2.5" fill={D} /><circle cx="64" cy="51" r="1.8" fill={D} />
    </svg>
  );
}
