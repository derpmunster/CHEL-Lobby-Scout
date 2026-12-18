import type { Club, Match, Player, SavedResult } from './types';

export type Grade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' | '–';
export const MIN_GAMES = 10;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const scale = (n: number, low: number, high: number) => clamp((n - low) / (high - low));
const toGrade = (s: number): Grade => (s >= 0.85 ? 'A+' : s >= 0.7 ? 'A' : s >= 0.55 ? 'B' : s >= 0.4 ? 'C' : s >= 0.25 ? 'D' : 'F');

/** 0 to 1, or null when there are too few games to judge. */
export function playerScore(p: Player): number | null {
  if (p.goalie) {
    if (p.goalie.games < MIN_GAMES) return null;
    return 0.65 * scale(p.goalie.savePct, 0.65, 0.85) + 0.35 * scale(-p.goalie.gaa, -5, -1.8);
  }
  const s = p.skater;
  if (!s || s.games < MIN_GAMES) return null;
  const points = (s.goals + s.assists) / s.games;
  const defence = p.position === 'LD' || p.position === 'RD';
  const scoring = scale(points, 0.4, defence ? 2.3 : 3);
  const plus = scale(s.plusMinus / s.games, -1, 1.5);
  const puck = scale((s.takeaways - s.giveaways) / s.games, -4, 3);
  return defence ? 0.3 * scoring + 0.45 * plus + 0.25 * puck : 0.5 * scoring + 0.35 * plus + 0.15 * puck;
}
export function playerGrade(p: Player): Grade {
  const s = playerScore(p);
  return s === null ? '–' : toGrade(s);
}

export const clubGames = (c: Club) => c.wins + c.losses + c.otLosses;
export const winPct = (c: Club) => (clubGames(c) ? c.wins / clubGames(c) : 0);
export const goalDiff = (c: Club) => (clubGames(c) ? (c.goalsFor - c.goalsAgainst) / clubGames(c) : 0);

export function clubScore(c: Club): number | null {
  if (clubGames(c) < MIN_GAMES) return null;
  return 0.6 * scale(winPct(c), 0.2, 0.8) + 0.4 * scale(goalDiff(c), -2, 2);
}
export function clubGrade(c: Club): Grade {
  const s = clubScore(c);
  return s === null ? '–' : toGrade(s);
}

const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

/** Rough chance that `a` beats `b`, from season record and goal difference. */
export function winEstimate(a: Club, b: Club): number {
  const strength = (c: Club) => logit((c.wins + 5) / (clubGames(c) + 10)) * 0.7 + goalDiff(c) * 0.2;
  return sigmoid(strength(a) - strength(b));
}

/** How often a game played like this is won, judging by play rather than score. */
export function deservedWin(m: Match): number {
  const share = (x: number, y: number) => (x + y ? x / (x + y) - 0.5 : 0);
  return sigmoid(
    5 * share(m.us.shots, m.them.shots) + 3 * share(m.us.attackSeconds, m.them.attackSeconds) +
    4 * (m.us.passPct - m.them.passPct) + 0.15 * (m.us.ppChances - m.them.ppChances),
  );
}

export interface HeadToHead { wins: number; losses: number; otLosses: number; goalsFor: number; goalsAgainst: number; games: SavedResult[] }

const key = (s: string) => s.trim().toLowerCase();

/** Saved results against one club, newest first. Matches on id, or on name for clubs typed by hand. */
export function headToHead(results: SavedResult[], club: { id: string | null; name: string }): HeadToHead {
  const games = results
    .filter((r) => (r.clubId && club.id ? r.clubId === club.id : key(r.opponentName) === key(club.name)))
    .sort((a, b) => b.playedAt - a.playedAt);
  return { ...tally(games), games };
}
export function tally(games: SavedResult[]) {
  const t = { wins: 0, losses: 0, otLosses: 0, goalsFor: 0, goalsAgainst: 0 };
  for (const g of games) {
    t.goalsFor += g.us; t.goalsAgainst += g.them;
    if (g.us > g.them) t.wins++;
    else if (g.overtime) t.otLosses++;
    else t.losses++;
  }
  return t;
}
export const recordText = (t: { wins: number; losses: number; otLosses: number }) => `${t.wins}–${t.losses}–${t.otLosses}`;

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** Short, rule-based pointers. Each one states the number it rests on. */
export function gamePlan(club: Club | null, lineup: Player[]): string[] {
  const tips: string[] = [];
  const skaters = lineup.filter((p) => p.skater && p.skater.games >= MIN_GAMES);
  const per = (p: Player, f: 'goals' | 'assists' | 'hits' | 'giveaways') => p.skater![f] / p.skater!.games;
  const top = (f: 'goals' | 'assists' | 'hits' | 'giveaways') => [...skaters].sort((a, b) => per(b, f) - per(a, f))[0];
  if (skaters.length) {
    const shooter = top('goals');
    tips.push(`Cover ${shooter.gamertag} (${shooter.position}) in the slot: ${per(shooter, 'goals').toFixed(1)} goals a game.`);
    const passer = top('assists');
    if (passer !== shooter) tips.push(`Take away ${passer.gamertag}'s passing lanes: ${per(passer, 'assists').toFixed(1)} assists a game.`);
    const loose = top('giveaways');
    if (per(loose, 'giveaways') >= 5) tips.push(`Pressure ${loose.gamertag}: ${per(loose, 'giveaways').toFixed(1)} giveaways a game.`);
    const hitter = top('hits');
    if (per(hitter, 'hits') >= 4) tips.push(`Move the puck early near ${hitter.gamertag}: ${per(hitter, 'hits').toFixed(1)} hits a game.`);
  }
  const goalie = lineup.find((p) => p.goalie && p.goalie.games >= MIN_GAMES);
  if (goalie?.goalie) {
    const pct = `${(goalie.goalie.savePct * 100).toFixed(1)}% saves`;
    tips.push(goalie.goalie.savePct < 0.74
      ? `Shoot often on ${goalie.gamertag}: only ${pct}.`
      : goalie.goalie.savePct >= 0.8
        ? `Work for high-quality chances on ${goalie.gamertag}: ${pct}.`
        : `${goalie.gamertag} is average in net: ${pct}.`);
  }
  if (club && club.recentMatches.length >= 3) {
    const against = avg(club.recentMatches.map((m) => m.us.goals - m.them.goals));
    if (against >= 1) tips.push(`They're in form: winning by ${against.toFixed(1)} goals on average over their last ${club.recentMatches.length}.`);
    if (against <= -1) tips.push(`They're struggling: losing by ${(-against).toFixed(1)} goals on average over their last ${club.recentMatches.length}.`);
  }
  return tips;
}

