import type { SavedResult } from './types';

/** One spelling per club or player: case and spacing don't matter. The database does the same for clubs. */
export const nameKey = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

export interface Tally { wins: number; losses: number; otLosses: number; goalsFor: number; goalsAgainst: number }
export function tally(games: { us: number; them: number; overtime: boolean }[]): Tally {
  const t = { wins: 0, losses: 0, otLosses: 0, goalsFor: 0, goalsAgainst: 0 };
  for (const g of games) {
    t.goalsFor += g.us; t.goalsAgainst += g.them;
    if (g.us > g.them) t.wins++;
    else if (g.overtime) t.otLosses++;
    else t.losses++;
  }
  return t;
}
export const recordText = (t: Tally) => `${t.wins}–${t.losses}–${t.otLosses}`;

const newest = (a: SavedResult, b: SavedResult) => b.playedAt - a.playedAt;
export const against = (results: SavedResult[], club: string) => results.filter((r) => nameKey(r.opponentName) === nameKey(club)).sort(newest);
export const withPlayer = (results: SavedResult[], tag: string) => results.filter((r) => r.players.some((p) => nameKey(p) === nameKey(tag))).sort(newest);

export interface MetClub { name: string; games: SavedResult[] }
/** Every club the user has played, most recently met first. */
export function clubsMet(results: SavedResult[]): MetClub[] {
  const clubs = new Map<string, MetClub>();
  for (const r of [...results].sort(newest)) {
    const k = nameKey(r.opponentName);
    const c = clubs.get(k);
    if (c) c.games.push(r); else clubs.set(k, { name: r.opponentName, games: [r] });
  }
  return [...clubs.values()];
}

export function playersMet(results: SavedResult[]): string[] {
  const tags = new Map<string, string>();
  for (const r of results) for (const p of r.players) if (!tags.has(nameKey(p))) tags.set(nameKey(p), p);
  return [...tags.values()];
}
/** The club a player last faced us with. */
export const lastClubOf = (results: SavedResult[], tag: string) => withPlayer(results, tag)[0]?.opponentName ?? null;
