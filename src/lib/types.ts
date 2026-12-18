export type Position = 'C' | 'LW' | 'RW' | 'LD' | 'RD' | 'G';

export interface Skater {
  games: number; goals: number; assists: number; plusMinus: number;
  shots: number; hits: number; takeaways: number; giveaways: number; passPct: number;
}
export interface Goalie { games: number; savePct: number; gaa: number; shutouts: number }

export interface Player {
  gamertag: string;
  clubId: string | null;
  position: Position;
  gamesByPosition: Partial<Record<Position, number>>;
  skater: Skater | null;
  goalie: Goalie | null;
}

export interface MatchLine {
  gamertag: string; position: Position; goals: number; assists: number;
  shots: number; hits: number; saves?: number; shotsAgainst?: number;
}
export interface MatchSide {
  clubId: string; name: string; goals: number; shots: number; hits: number;
  attackSeconds: number; passPct: number; ppGoals: number; ppChances: number;
  players: MatchLine[];
}
export interface Match { id: string; endedAt: number; overtime: boolean; us: MatchSide; them: MatchSide }

export interface Club {
  id: string; name: string; division: number;
  wins: number; losses: number; otLosses: number;
  goalsFor: number; goalsAgainst: number;
  memberTags: string[];
  /** Newest first. EA's feed only ever returns the last five. */
  recentMatches: Match[];
}

/** A result the user typed in after a game. The only source of head-to-head history. */
export interface SavedResult {
  id: string; clubId: string | null; opponentName: string; playedAt: number;
  us: number; them: number; overtime: boolean; note: string;
}

export interface AppData {
  version: 1;
  /** False until the user finishes or skips the first-launch setup. */
  onboarded: boolean;
  myClub: { id: string | null; name: string };
  teammates: string[];
  results: SavedResult[];
  notes: Record<string, string>;
  seenClubs: string[];
  seenPlayers: string[];
  scans: { id: string; at: number; clubId: string | null; tags: string[] }[];
}
