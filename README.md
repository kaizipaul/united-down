# Are Man United going down?

Next.js 16 (App Router). The page is mobile-first, server-rendered, and refreshes every 30 minutes.

## Run
    npm install
    npm run thresholds   # once: downloads 31 seasons of CSVs, writes data/thresholds.json
    npm run dev

## Data
- **Live season:** Fantasy Premier League JSON (`/api/fixtures/` + `/api/bootstrap-static/`). No key needed. It's fetched server-side because of CORS.
- **Fallback:** football-data.org v4. Set `FOOTBALL_DATA_TOKEN` (the free tier includes the PL).
- **History:** football-data.co.uk `E0.csv`, 1995-96 to 2025-26 (every 20-team season).
  - *Doom line* = the lowest points total of any team that survived at that game, minus 1.
  - *Safe line* = the highest points total of any team that went down at that game, plus 1.
  - *Chance* = the share of past teams on the same points after the same number of games who went down (the window widens by ±1 or ±2 points until there are at least 8 teams).

If FPL blocks your host's IP (it sometimes does with cloud IPs), add the football-data.org token.
