// Tiny glowing curve of cumulative points, for the odds card.
export default function Sparkline({ values }: { values: number[] }) {
  const W = 110, H = 44;
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (W - 6) + 3, H - 4 - (v / max) * (H - 8)] as const);
  const d = pts
    .map(([px, py], i) => {
      if (!i) return `M${px},${py}`;
      const [qx, qy] = pts[i - 1];
      const mx = (qx + px) / 2;
      return `C${mx},${qy} ${mx},${py} ${px},${py}`;
    })
    .join(" ");
  const [lx, ly] = pts.at(-1)!;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="spark" aria-hidden="true">
      <defs>
        <linearGradient id="sparkFill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--red)" stopOpacity="0.35" />
          <stop offset="1" stopColor="var(--red)" stopOpacity="0" />
        </linearGradient>
        <filter id="sglow"><feGaussianBlur stdDeviation="2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <path d={`${d} L${lx},${H} L3,${H} Z`} fill="url(#sparkFill)" />
      <path d={d} fill="none" stroke="var(--red)" strokeWidth="1.6" filter="url(#sglow)" />
      <line x1={lx} x2={lx} y1={0} y2={H} stroke="var(--border-strong)" strokeDasharray="2 2" />
      <circle cx={lx} cy={ly} r="2.6" fill="#fff" />
    </svg>
  );
}
