import type { Club, Player } from '../lib/types';
import { sampleSource } from './sample';

/**
 * Everything the app knows about other clubs and players comes through here.
 * To add live stats later, write another StatsSource and change `stats` below.
 * Each call must be caused by something the user did. Do not poll.
 */
export interface StatsSource {
  isSample: boolean;
  getClub(id: string): Promise<Club | null>;
  getPlayer(gamertag: string): Promise<Player | null>;
  searchClubs(query: string): Promise<Club[]>;
  searchPlayers(query: string): Promise<Player[]>;
}

export const stats: StatsSource = sampleSource;
