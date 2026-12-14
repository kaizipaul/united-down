export type Match = {
  kickoff: string;
  home: string;
  away: string;
  homeGoals: number | null;
  awayGoals: number | null;
  finished: boolean;
};

export type Season = { matches: Match[]; team: string; source: "fpl" | "football-data" | "sample" };

type FplTeam = { id: number; name: string; short_name: string };
type FplFixture = {
  kickoff_time: string | null;
  team_h: number;
  team_a: number;
  team_h_score: number | null;
  team_a_score: number | null;
  finished: boolean;
  finished_provisional: boolean;
};
type FdMatch = {
  utcDate: string;
  status: string;
  homeTeam: { shortName: string };
  awayTeam: { shortName: string };
  score: { fullTime: { home: number | null; away: number | null } };
};

const REVALIDATE = 60 * 30; // 30 min

// Source 1: Fantasy Premier League JSON (no key). Fetched server-side; the browser would hit CORS.
async function fromFPL(): Promise<Season> {
  const opts = { next: { revalidate: REVALIDATE }, headers: { "User-Agent": "Mozilla/5.0" } };
  const [boot, fixtures]: [{ teams: FplTeam[] }, FplFixture[]] = await Promise.all([
    fetch("https://fantasy.premierleague.com/api/bootstrap-static/", opts).then((r) => {
      if (!r.ok) throw new Error(`FPL ${r.status}`);
      return r.json();
    }),
    fetch("https://fantasy.premierleague.com/api/fixtures/", opts).then((r) => {
      if (!r.ok) throw new Error(`FPL ${r.status}`);
      return r.json();
    }),
  ]);
  const names: Record<number, string> = Object.fromEntries(boot.teams.map((t) => [t.id, t.name]));
  const team = boot.teams.find((t) => t.short_name === "MUN")?.name ?? "Man Utd";
  const matches: Match[] = fixtures
    .filter((f) => f.kickoff_time)
    .map((f) => ({
      kickoff: f.kickoff_time!,
      home: names[f.team_h],
      away: names[f.team_a],
      homeGoals: f.team_h_score,
      awayGoals: f.team_a_score,
      // `finished` waits for bonus points to be confirmed, often a day after full time.
      finished: f.finished || f.finished_provisional,
    }));
  return { matches, team, source: "fpl" };
}

// Source 2: football-data.org (free key in FOOTBALL_DATA_TOKEN).
async function fromFootballData(): Promise<Season> {
  const token = process.env.FOOTBALL_DATA_TOKEN;
  if (!token) throw new Error("no token");
  const r = await fetch("https://api.football-data.org/v4/competitions/PL/matches", {
    headers: { "X-Auth-Token": token },
    next: { revalidate: REVALIDATE },
  });
  if (!r.ok) throw new Error(`football-data ${r.status}`);
  const json: { matches: FdMatch[] } = await r.json();
  const matches: Match[] = json.matches.map((m) => ({
    kickoff: m.utcDate,
    home: m.homeTeam.shortName,
    away: m.awayTeam.shortName,
    homeGoals: m.score.fullTime.home,
    awayGoals: m.score.fullTime.away,
    finished: m.status === "FINISHED",
  }));
  return { matches, team: "Man United", source: "football-data" };
}

// Source 3: the numbers from the screenshot, so the UI always renders.
function sample(): Season {
  // United's scorelines [for, against], matching the screenshot's 11 pts from 15.
  const scores: [number, number][] = [
    [0, 2], [2, 1], [1, 1], [1, 3], [2, 2], [0, 0], [1, 1], [0, 1],
    [1, 4], [2, 2], [0, 2], [1, 2], [0, 3], [3, 1], [1, 2],
  ];
  const start = Date.UTC(2026, 7, 22);
  const day = 7 * 864e5;
  const matches: Match[] = scores.map(([f, a], i) => {
    const home = i % 2 === 0;
    return {
      kickoff: new Date(start + i * day).toISOString(),
      home: home ? "Man Utd" : "Opponent",
      away: home ? "Opponent" : "Man Utd",
      homeGoals: home ? f : a,
      awayGoals: home ? a : f,
      finished: true,
    };
  });
  for (let i = 15; i < 18; i++)
    matches.push({
      kickoff: new Date(Date.now() + (i - 14) * day).toISOString(),
      home: i % 2 ? "Opponent" : "Man Utd",
      away: i % 2 ? "Man Utd" : "Opponent",
      homeGoals: null,
      awayGoals: null,
      finished: false,
    });
  return { matches, team: "Man Utd", source: "sample" };
}

export async function getSeason(): Promise<Season> {
  for (const src of [fromFPL, fromFootballData]) {
    try {
      return await src();
    } catch (e) {
      console.warn(String(e));
    }
  }
  return sample();
}
