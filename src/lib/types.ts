/** A match the user saved. Only club names, score, overtime and date can ever be shared. */
export interface SavedResult {
  id: string;
  /** The user's club when the match was saved. */
  club: string;
  opponentName: string;
  playedAt: number;
  us: number;
  them: number;
  overtime: boolean;
  /** Stays on the phone. */
  note: string;
  /** Opposing gamertags. Stays on the phone. */
  players: string[];
  /** False for matches that came from a teammate's backup. Those are theirs to share, not ours. */
  own: boolean;
  /** What the server last received, so edits can be spotted. Null if never shared. */
  shared: string | null;
}

export interface AppData {
  version: 2;
  /** False until the user finishes or skips the first-launch setup. */
  onboarded: boolean;
  club: string;
  teammates: string[];
  results: SavedResult[];
  /** Keys are `club:<name>` and `player:<gamertag>`, in lower case. */
  notes: Record<string, string>;
  /** Nothing is uploaded unless this is 'on'. */
  sharing: 'unasked' | 'on' | 'off';
  /** Ids of shared matches the user deleted, waiting to be removed from the server. */
  toUnshare: string[];
}
