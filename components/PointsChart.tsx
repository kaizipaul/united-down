type Props = { cumulative: number[]; doomLine: number[]; safeLine: number[] };

const W = 360, H = 270, PAD = { l: 26, r: 34, t: 14, b: 22 };
const GAMES = 38;

export default function PointsChart({ cumulative, doomLine, safeLine }: Props) {
  const maxY = Math.ceil((Math.max(42, ...safeLine) + 4) / 10) * 10;
  const x = (g: number) => PAD.l + ((g - 1) / (GAMES - 1)) * (W - PAD.l - PAD.r);
  const y = (p: number) => H - PAD.b - (Math.max(p, 0) / maxY) * (H - PAD.t - PAD.b);
  const top = y(maxY), bottom = y(0), left = x(1), right = x(GAMES);

  const step = (line: number[]) =>
    line.map((p, i) => (i ? `H${x(i + 1)} V${y(p)}` : `M${left},${y(p)}`)).join(" ");
  const safeD = step(safeLine);
  const doomD = step(doomLine);

  // Smooth United line (monotone-ish cubic between points)
  const pts = cumulative.map((p, i) => [x(i + 1), y(p)] as const);
  const united = pts
    .map(([px, py], i) => {
      if (!i) return `M${px},${py}`;
      const [qx, qy] = pts[i - 1];
      const mx = (qx + px) / 2;
      return `C${mx},${qy} ${mx},${py} ${px},${py}`;
    })
    .join(" ");
  const last = pts.at(-1);
  const lastVal = cumulative.at(-1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="United's points against historical safe and doomed lines">
      <defs>
        <linearGradient id="united" x1="0" x2="1">
          <stop offset="0" stopColor="var(--yellow)" />
          <stop offset="0.5" stopColor="var(--orange)" />
          <stop offset="1" stopColor="var(--red)" />
        </linearGradient>
        <linearGradient id="safeFill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--green)" stopOpacity="0.02" />
          <stop offset="1" stopColor="var(--green)" stopOpacity="0.16" />
        </linearGradient>
        <pattern id="dots" width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.6" fill="var(--muted)" opacity="0.45" />
        </pattern>
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* grid */}
      {Array.from({ length: maxY / 10 + 1 }, (_, i) => i * 10).map((t) => (
        <g key={t}>
          <line x1={left} x2={right} y1={y(t)} y2={y(t)} className="grid" />
          <text x={left - 6} y={y(t) + 3} className="tick" textAnchor="end">{t}</text>
        </g>
      ))}
      {[1, 6, 11, 16, 21, 26, 31, 38].map((g) => (
        <g key={g}>
          <line x1={x(g)} x2={x(g)} y1={top} y2={bottom} className="grid" />
          <text x={x(g)} y={H - 6} className="tick" textAnchor="middle">{g}</text>
        </g>
      ))}

      {/* zones */}
      <path d={`${safeD} V${top} H${left} Z`} fill="url(#safeFill)" />
      <path d={`${doomD} V${bottom} H${left} Z`} fill="url(#dots)" />
      <path d={safeD} className="line-safe" filter="url(#glow)" />
      <path d={doomD} className="line-doom" />

      {/* United */}
      {last && (
        <>
          <line x1={last[0]} x2={last[0]} y1={top} y2={bottom} className="cursor" />
          <path d={united} stroke="url(#united)" className="line-united" filter="url(#glow)" />
          <circle cx={last[0]} cy={last[1]} r={4.5} className="dot" />
          <g transform={`translate(${last[0] + 8},${last[1] - 9})`}>
            <rect width="24" height="18" rx="3" className="tag" />
            <text x="12" y="12.5" textAnchor="middle" className="tag-text">{lastVal}</text>
          </g>
        </>
      )}
    </svg>
  );
}
