import { getSeason } from "@/lib/data";
import { computeVerdict } from "@/lib/verdict";
import PointsChart from "@/components/PointsChart";
import MatchBars from "@/components/MatchBars";
import Sparkline from "@/components/Sparkline";
import ShareButton from "@/components/ShareButton";
import OddsMeter from "@/components/OddsMeter";
import ChartTabs from "@/components/ChartTabs";

export const revalidate = 1800;

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).toUpperCase();
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

export default async function Home() {
  const season = await getSeason();
  const v = computeVerdict(season);
  const pct = Math.round(v.chance * 100);
  const mood = pct >= 60 ? "bad" : pct >= 25 ? "meh" : "ok";
  const last5 = v.form.reduce((s, r) => s + (r === "W" ? 3 : r === "D" ? 1 : 0), 0);

  return (
    <main>
      {/* Season ticker: one cell per league game */}
      <div className="ticker" aria-label={`${v.played} of 38 games played`}>
        <span className="br">[</span>
        <div className="cells">
          {Array.from({ length: 38 }, (_, i) => (
            <i key={i} className={v.log[i]?.result ?? "todo"} />
          ))}
        </div>
        <span className="br">]</span>
      </div>

      <header className="hero">
        <div>
          <p className="kicker mono">MAN UNITED · 2026/27</p>
          <h1 className="display mono">
            RELEGATION
            <br />
            WATCH
          </h1>
        </div>
        <dl className="readout mono">
          <Read k="PTS" v={v.points} />
          <Read k="GP" v={`${v.played}/38`} />
          <Read k="PPG" v={v.ppg.toFixed(2)} />
          <Read k="POS" v={v.position ? ordinal(v.position) : "—"} />
        </dl>
      </header>

      <section className="panel headline">
        <ChartTabs
          played={v.played}
          trajectory={
            <>
              <Legend
                items={[
                  ["united", "man-utd"],
                  ["safe", "safe-line"],
                  ["doom", "doom-line"],
                  ["dots", "all-down"],
                ]}
              />
              <div className="chart-wrap">
                <PointsChart cumulative={v.cumulative} doomLine={v.doomLine} safeLine={v.safeLine} />
              </div>
            </>
          }
          breakdown={
            <>
              <Legend
                items={[
                  ["for", "scored"],
                  ["against", "conceded"],
                  ["W", "win"],
                  ["L", "loss"],
                ]}
              />
              <div className="chart-wrap">
                <MatchBars log={v.log} />
              </div>
            </>
          }
        />
      </section>

      <section className={`odds panel ${mood}`}>
        <div className="odds-top">
          <OddsMeter pct={pct} />
          <Sparkline values={[0, ...v.cumulative]} />
        </div>
        <p className="verdict">{v.headline}</p>
        <p className="basis">{v.chanceBasis}</p>
      </section>

      <section className="panel">
        <div className="metrics">
          <Metric label="Above doom line" value={signed(v.gapToDoom)} note="pts of cushion" up={v.gapToDoom > 0} />
          <Metric label="On pace for" value={`${v.projected}`} note="pts over 38" up={v.projected >= 36} />
        </div>
        <ul className="rows">
          <Row k="Gap to safe line" v={`${signed(-v.gapToSafe)} pts`} />
          <Row k="Last five" v={`${v.form.join(" ")} · ${last5} pts`} />
          <Row k="Points needed (38 pace)" v={`${Math.max(0, 36 - v.points)} from ${38 - v.played}`} />
        </ul>
      </section>

      {v.next.length > 0 && (
        <section className="panel">
          <PanelHead title="NEXT UP" chips={[`${v.next.length} FIXTURES`]} />
          <ul className="rows">
            {v.next.map((m) => (
              <Row
                key={m.kickoff}
                k={m.home === season.team ? `vs ${m.away} (H)` : `at ${m.home} (A)`}
                v={fmtDate(m.kickoff)}
              />
            ))}
          </ul>
        </section>
      )}

      <ShareButton text={`Man United relegation odds: ${pct}%. ${v.points} pts from ${v.played} games.`} />

      <footer className="mono">
        {season.source === "sample" && <p className="warn">[ ! ] LIVE DATA UNAVAILABLE. SHOWING SAMPLE NUMBERS.</p>}
        <p>
          SRC: {season.source === "fpl" ? "FANTASY PREMIER LEAGUE" : season.source === "football-data" ? "FOOTBALL-DATA.ORG" : "SAMPLE"} · HISTORY: FOOTBALL-DATA.CO.UK 1995–2026
        </p>
        <p className="credit">
          IDEA: GRAPH BY{" "}
          <a href="https://x.com/NDR_lufc" target="_blank" rel="noopener noreferrer">
            @NDR_lufc
          </a>{" "}
          ON X
        </p>
        <p>NOT AFFILIATED WITH ANYONE, LEAST OF ALL UNITED.</p>
        <p className="credit">
          MADE BY{" "}
          <a href="https://x.com/mykved" target="_blank" rel="noopener noreferrer">
            @mykved
          </a>{" "}
          ON X 🇹🇿
        </p>
      </footer>
    </main>
  );
}

function Read({ k, v }: { k: string; v: string | number }) {
  return (
    <div className="read">
      <span className="br">[</span>
      <dt>{k}:</dt>
      <dd>{v}</dd>
      <span className="br">]</span>
    </div>
  );
}

function PanelHead({ title, chips }: { title: string; chips: string[] }) {
  return (
    <div className="panel-head">
      <h2 className="mono">{title}</h2>
      <div className="chips">
        {chips.map((c) => {
          const [a, b] = c.includes(":") ? c.split(":") : [null, c];
          return (
            <span key={c} className="chip mono">
              {a && <span className="dim">{a}:</span>}
              {b}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="legend mono">
      {items.map(([cls, label]) => (
        <div key={label} className="leg">
          <span className="br">[</span>
          <i className={`sw ${cls}`} />
          <span>{label}</span>
          <span className="br">]</span>
        </div>
      ))}
    </div>
  );
}

function Metric({ label, value, note, up }: { label: string; value: string; note: string; up: boolean }) {
  return (
    <div className="metric">
      <p className="label">
        <span className={up ? "pos" : "neg"}>{up ? "▲" : "▼"}</span> {label}
      </p>
      <p className="metric-num mono">{value}</p>
      <p className={`note mono ${up ? "pos" : "neg"}`}>{note}</p>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <li>
      <span>{k}</span>
      <span className="mono">{v}</span>
    </li>
  );
}
