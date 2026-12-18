import { nameKey } from './analysis';
import type { AppData, SavedResult } from './types';

/** The whole of what leaves the phone for one match. No gamertags, notes or photos. */
export interface SharedGame {
  id: string; club: string; opponent: string; goals_for: number; goals_against: number; overtime: boolean; played_at: string;
}
export const toShared = (r: SavedResult): SharedGame => ({
  id: r.id, club: r.club.trim(), opponent: r.opponentName.trim(), goals_for: r.us, goals_against: r.them,
  overtime: r.overtime, played_at: new Date(r.playedAt).toISOString(),
});
export const fingerprint = (r: SavedResult) => JSON.stringify(toShared(r));

const validName = (s: string) => s.trim().length >= 1 && s.trim().length <= 40;
/** Matches to send now: the user agreed, saved them personally, and the server lacks the latest version. */
export const waiting = (d: AppData) => (d.sharing !== 'on' ? []
  : d.results.filter((r) => r.own && validName(r.club) && validName(r.opponentName) && nameKey(r.club) !== nameKey(r.opponentName) && r.shared !== fingerprint(r)));

/** A match in the shared record, seen from one club's side. */
export interface PoolGame { opponent: string; us: number; them: number; overtime: boolean; playedAt: number; confirmed: boolean }

export interface Server {
  upload(games: SharedGame[]): Promise<void>;
  remove(ids: string[]): Promise<void>;
  removeAll(): Promise<void>;
  clubGames(name: string): Promise<PoolGame[]>;
}

/** Sends what is waiting and reports what changed, so edits made meanwhile are not lost. */
export async function sync(d: AppData, server: Server): Promise<(now: AppData) => AppData> {
  if (d.toUnshare.length) await server.remove(d.toUnshare);
  const games = waiting(d);
  if (games.length) await server.upload(games.map(toShared));
  const sent = new Map(games.map((r) => [r.id, fingerprint(r)]));
  return (now) => {
    const kept = new Set(now.results.map((r) => r.id));
    return {
      ...now,
      results: now.results.map((r) => (sent.has(r.id) ? { ...r, shared: sent.get(r.id)! } : r)),
      // A match deleted while it was being sent still has to come off the server.
      toUnshare: [...now.toUnshare.filter((id) => !d.toUnshare.includes(id)), ...[...sent.keys()].filter((id) => !kept.has(id) && !now.toUnshare.includes(id))],
    };
  };
}
