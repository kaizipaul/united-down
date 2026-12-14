import type { Verdict } from "@/lib/verdict";

const W = 360, H = 170, PAD = { l: 6, r: 6, t: 8, b: 20 };
const GAMES = 38;

// Diverging bars per match: goals scored rise, goals conceded drop.
export default function MatchBars({ log }: { log: Verdict["log"] }) {
  const max = Math.max(3, ...log.map((m) => Math.max(m.gf, m.ga)));
  const mid = PAD.t + (H - PAD.t - PAD.b) / 2;
  const half = (H - PAD.t - PAD.b) / 2 - 4;
  const slot = (W - PAD.l - PAD.r) / GAMES;
  const bw = slot * 0.62;
  const unit = half / max;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Goals scored and conceded in each match">
      {[-1, 0, 1].map((k) => (
        <line key={k} x1={PAD.l} x2={W - PAD.r} y1={mid + k * half} y2={mid + k * half} className={k ? "grid" : "axis"} />
      ))}
      {Array.from({ length: GAMES }, (_, i) => {
        const m = log[i];
        const cx = PAD.l + slot * i + (slot - bw) / 2;
        if (!m) return <rect key={i} x={cx} y={mid - 1} width={bw} height={2} className="bar-empty" />;
        return (
          <g key={i}>
            {m.gf > 0 && <rect x={cx} y={mid - m.gf * unit} width={bw} height={m.gf * unit} rx="1" className="bar-for" />}
            {m.ga > 0 && <rect x={cx} y={mid} width={bw} height={m.ga * unit} rx="1" className="bar-against" />}
            <rect x={cx} y={mid - 1.5} width={bw} height={3} className={`bar-res ${m.result}`} />
          </g>
        );
      })}
      {[1, 6, 11, 16, 21, 26, 31, 38].map((g) => (
        <text key={g} x={PAD.l + slot * (g - 1) + slot / 2} y={H - 5} textAnchor="middle" className="tick">{g}</text>
      ))}
    </svg>
  );
}
