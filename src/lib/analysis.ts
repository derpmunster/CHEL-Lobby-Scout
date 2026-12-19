import type { PlayerLine, SavedResult } from './types';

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

type Match = Pick<SavedResult, 'us' | 'them' | 'lines'>;
/** True if both were read from the score screen of one match. Gamertags are left out and two lines may differ, since photos vary and people make corrections. */
export function sameMatch(a: Match, b: Match): boolean {
  if (a.lines.length < 3 || a.lines.length !== b.lines.length || a.us !== b.us || a.them !== b.them) return false;
  const rest = b.lines.map(boxScore);
  const differ = a.lines.map(boxScore).filter((l) => { const i = rest.indexOf(l); if (i >= 0) rest.splice(i, 1); return i < 0; }).length;
  return differ <= (a.lines.length > 7 ? 2 : 0);
}
const boxScore = (l: PlayerLine) => [l.side, l.position, l.goals, l.assists, l.saves].join();

export const lineOf = (r: SavedResult, tag: string) => r.lines.find((l) => nameKey(l.tag) === nameKey(tag));

export interface PlayerTotals { tag: string; games: number; goals: number; assists: number; /** Goalie games, saves and shots faced. */ inGoal: number; saves: number; shots: number }
/** What every player on one side has done in the saved matches, most points first. */
export function playerTotals(results: SavedResult[], side: PlayerLine['side']): PlayerTotals[] {
  const players = new Map<string, PlayerTotals>();
  for (const r of [...results].sort(newest)) for (const l of r.lines) {
    if (l.side !== side) continue;
    const k = nameKey(l.tag);
    const p = players.get(k) ?? { tag: l.tag, games: 0, goals: 0, assists: 0, inGoal: 0, saves: 0, shots: 0 };
    players.set(k, p);
    p.games++; p.goals += l.goals; p.assists += l.assists;
    if (l.saves !== null) {
      p.inGoal++; p.saves += l.saves;
      p.shots += l.savePct ? Math.round(l.saves / l.savePct) : l.saves + (side === 'us' ? r.them : r.us);
    }
  }
  return [...players.values()].sort((a, b) => b.goals + b.assists - a.goals - a.assists || b.goals - a.goals || b.games - a.games);
}
