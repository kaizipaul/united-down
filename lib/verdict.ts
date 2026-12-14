import data from "@/data/thresholds.json";

type Thresholds = {
  doomLine: number[];
  safeLine: number[];
  buckets?: Record<string, [number, number]>[];
  approximate?: boolean;
};
const thresholds = data as Thresholds;
import type { Match, Season } from "./data";

export type Result = "W" | "D" | "L";

export type Verdict = {
  played: number;
  points: number;
  ppg: number;
  projected: number;
  form: Result[];
  cumulative: number[];
  position: number | null;
  doomLine: number[];
  safeLine: number[];
  gapToDoom: number;
  gapToSafe: number;
  log: { gf: number; ga: number; result: Result; opponent: string; home: boolean }[];
  chance: number; // 0..1
  chanceBasis: string;
  headline: string;
  next: Match[];
  approximate: boolean;
};

const resultFor = (m: Match, team: string): Result => {
  const mine = m.home === team ? m.homeGoals! : m.awayGoals!;
  const theirs = m.home === team ? m.awayGoals! : m.homeGoals!;
  return mine > theirs ? "W" : mine < theirs ? "L" : "D";
};
const pts = { W: 3, D: 1, L: 0 };

function leaguePosition(matches: Match[], team: string) {
  const t: Record<string, { p: number; gd: number; gf: number }> = {};
  for (const m of matches.filter((x) => x.finished)) {
    for (const [side, g, c] of [
      [m.home, m.homeGoals!, m.awayGoals!],
      [m.away, m.awayGoals!, m.homeGoals!],
    ] as const) {
      const r = (t[side] ??= { p: 0, gd: 0, gf: 0 });
      r.p += g > c ? 3 : g === c ? 1 : 0;
      r.gd += g - c;
      r.gf += g;
    }
  }
  const table = Object.entries(t).sort(([, a], [, b]) => b.p - a.p || b.gd - a.gd || b.gf - a.gf);
  if (table.length < 20) return null;
  return table.findIndex(([n]) => n === team) + 1;
}

export function computeVerdict({ matches, team }: Season): Verdict {
  const ours = matches
    .filter((m) => m.home === team || m.away === team)
    .sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  const done = ours.filter((m) => m.finished);
  const results = done.map((m) => resultFor(m, team));
  const cumulative = results.reduce<number[]>((acc, r) => [...acc, (acc.at(-1) ?? 0) + pts[r]], []);

  const played = done.length;
  const points = cumulative.at(-1) ?? 0;
  const k = Math.max(played - 1, 0);
  const { doomLine, safeLine, buckets, approximate } = thresholds;
  const doom = doomLine[k], safe = safeLine[k];

  // Chance: share of past teams on the same points at this stage who went down.
  // Widen the window by ±1, ±2 points until there are at least 8 teams to compare with.
  let chance: number, chanceBasis: string;
  const b = buckets?.[k];
  if (played === 0) {
    chance = 0.15;
    chanceBasis = "No games yet: 3 of 20 teams go down every season.";
  } else if (b && Object.keys(b).length) {
    let w = 0, total = 0, down = 0;
    while (total < 8 && w <= 4) {
      total = down = 0;
      for (let p = points - w; p <= points + w; p++) {
        const [t, d] = b[p] ?? [0, 0];
        total += t;
        down += d;
      }
      w++;
    }
    chance = total ? down / total : points <= doom ? 1 : 0;
    chanceBasis = `${down} of ${total} teams on ${w > 1 ? `${points - w + 1}–${points + w - 1}` : points} pts after ${played} games went down.`;
  } else {
    chance = points <= doom ? 1 : points >= safe ? 0 : (safe - points) / (safe - doom);
    chanceBasis = "Estimated from where United sit between the safe and doomed lines.";
  }

  const headline =
    points <= doom ? "Yes. History says it's over."
    : chance >= 0.6 ? "Probably."
    : chance >= 0.3 ? "It's a real possibility."
    : chance >= 0.1 ? "Unlikely, but sweating."
    : points >= safe ? "No. Breathe."
    : "Almost certainly not.";

  return {
    played,
    points,
    ppg: played ? points / played : 0,
    projected: played ? Math.round((points / played) * 38) : 0,
    form: results.slice(-5),
    cumulative,
    position: leaguePosition(matches, team),
    doomLine,
    safeLine,
    gapToDoom: points - doom,
    gapToSafe: safe - points,
    log: done.map((m, i) => {
      const home = m.home === team;
      return {
        gf: (home ? m.homeGoals : m.awayGoals) ?? 0,
        ga: (home ? m.awayGoals : m.homeGoals) ?? 0,
        result: results[i],
        opponent: home ? m.away : m.home,
        home,
      };
    }),
    chance,
    chanceBasis,
    headline,
    next: ours.filter((m) => !m.finished).slice(0, 3),
    approximate: !!approximate,
  };
}
