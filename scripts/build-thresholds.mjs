// Builds data/thresholds.json from football-data.co.uk results (1995-96 → 2025-26).
// Run locally: npm run thresholds
import { writeFileSync } from "node:fs";

const FIRST = 1995; // first 20-team / 38-game season
const LAST = 2025; // 2025-26
const GAMES = 38;

// On-pitch points are used for the cumulative curve; deductions only change who finished bottom 3.
const DEDUCTIONS = {
  "1996-Middlesbrough": 3,
  "2009-Portsmouth": 9,
  "2023-Everton": 8,
  "2023-Nott'm Forest": 4,
};

const code = (y) => `${String(y % 100).padStart(2, "0")}${String((y + 1) % 100).padStart(2, "0")}`;

function parseCsv(text) {
  const [head, ...rows] = text.replace(/^﻿/, "").trim().split(/\r?\n/);
  const cols = head.split(",");
  const i = (c) => cols.indexOf(c);
  return rows
    .map((r) => r.split(","))
    .filter((r) => r[i("HomeTeam")] && r[i("FTHG")] !== "")
    .map((r) => ({
      date: r[i("Date")],
      home: r[i("HomeTeam")],
      away: r[i("AwayTeam")],
      hg: +r[i("FTHG")],
      ag: +r[i("FTAG")],
    }));
}

const toTime = (d) => {
  const [dd, mm, yy] = d.split("/");
  const y = yy.length === 2 ? 2000 + +yy - (+yy > 90 ? 100 : 0) : +yy;
  return Date.UTC(y, +mm - 1, +dd);
};

const teamSeasons = []; // { season, team, cum: number[38], relegated }

for (let y = FIRST; y <= LAST; y++) {
  const url = `https://www.football-data.co.uk/mmz4281/${code(y)}/E0.csv`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  const matches = parseCsv(await res.text()).sort((a, b) => toTime(a.date) - toTime(b.date));

  const t = {};
  const get = (n) => (t[n] ??= { pts: [], gf: 0, ga: 0 });
  for (const m of matches) {
    const [hp, ap] = m.hg > m.ag ? [3, 0] : m.hg < m.ag ? [0, 3] : [1, 1];
    const h = get(m.home), a = get(m.away);
    h.pts.push(hp); a.pts.push(ap);
    h.gf += m.hg; h.ga += m.ag; a.gf += m.ag; a.ga += m.hg;
  }

  const table = Object.entries(t).map(([team, s]) => ({
    team,
    total: s.pts.reduce((x, p) => x + p, 0) - (DEDUCTIONS[`${y}-${team}`] ?? 0),
    gd: s.gf - s.ga,
    gf: s.gf,
    cum: s.pts.reduce((acc, p) => [...acc, (acc.at(-1) ?? 0) + p], []),
  }));
  if (table.length !== 20 || table.some((r) => r.cum.length !== GAMES))
    throw new Error(`Season ${y} looks incomplete`);

  table.sort((a, b) => b.total - a.total || b.gd - a.gd || b.gf - a.gf);
  table.forEach((r, idx) =>
    teamSeasons.push({ season: `${y}-${String((y + 1) % 100).padStart(2, "0")}`, team: r.team, cum: r.cum, relegated: idx >= 17 })
  );
  console.log(`✓ ${y}-${(y + 1) % 100}`);
}

const doomLine = [], safeLine = [], buckets = [];
for (let k = 0; k < GAMES; k++) {
  const survivors = teamSeasons.filter((s) => !s.relegated).map((s) => s.cum[k]);
  const relegated = teamSeasons.filter((s) => s.relegated).map((s) => s.cum[k]);
  doomLine.push(Math.min(...survivors) - 1); // everyone at/below went down
  safeLine.push(Math.max(...relegated) + 1); // everyone at/above stayed up
  const b = {};
  for (const s of teamSeasons) {
    const p = s.cum[k];
    b[p] ??= [0, 0];
    b[p][0]++;
    if (s.relegated) b[p][1]++;
  }
  buckets.push(b);
}

writeFileSync(
  new URL("../data/thresholds.json", import.meta.url),
  JSON.stringify({ source: "football-data.co.uk", seasons: `${FIRST}-${LAST + 1}`, approximate: false, doomLine, safeLine, buckets }, null, 0)
);
console.log("Wrote data/thresholds.json");
