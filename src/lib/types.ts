/** One player's line from the score screen. Never shared. */
export interface PlayerLine {
  tag: string;
  side: 'us' | 'them';
  /** C, LW, RW, LD, RD or G. Empty if unknown. */
  position: string;
  goals: number;
  assists: number;
  /** Goalies only. */
  saves: number | null;
  savePct: number | null;
}

/** A piece of a photo: its centre, size and tilt. */
export interface Box { x: number; y: number; w: number; h: number; angle: number }
export interface Word extends Box { text: string }
/** Everything readable in a photo. */
export interface Page { width: number; height: number; words: Word[] }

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
  /** Goals, assists and saves from the score screen, for both teams. Stays on the phone. */
  lines: PlayerLine[];
  /** False for matches that came from a teammate's backup. Those are theirs to share, not ours. */
  own: boolean;
  /** What the server last received, so edits can be spotted. Null if never shared. */
  shared: string | null;
}

export interface AppData {
  version: 2;
  /** False until the user answers or skips the first-launch popup. */
  onboarded: boolean;
  club: string;
  /** The user's own gamertag. */
  me: string;
  teammates: string[];
  /** True once the user has answered the card asking for teammates. */
  teamAsked: boolean;
  /** The club being played right now, so the score is one tap away even if the phone closed the app meanwhile. */
  current: { name: string; players: string[]; at: number } | null;
  results: SavedResult[];
  /** Keys are `club:<name>` and `player:<gamertag>`, in lower case. */
  notes: Record<string, string>;
  /** 'auto' follows the phone's light or dark setting. */
  look: 'auto' | 'light' | 'dark';
  /** Nothing is uploaded unless this is 'on'. */
  sharing: 'unasked' | 'on' | 'off';
  /** Ids of shared matches the user deleted, waiting to be removed from the server. */
  toUnshare: string[];
}
