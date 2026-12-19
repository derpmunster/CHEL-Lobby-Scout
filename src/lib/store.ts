import { nameKey, sameMatch } from './analysis';
import type { AppData, PlayerLine, SavedResult } from './types';

export const emptyData = (): AppData => ({
  version: 2, onboarded: false, club: '', me: '', teammates: [], teamAsked: false, current: null, results: [], notes: {}, look: 'auto', sharing: 'unasked', toUnshare: [],
});

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
/** Adds a gamertag unless it's empty or already there in any casing. */
export const addTag = (list: string[], tag: string) => {
  const t = tag.trim();
  return !t || list.some((x) => nameKey(x) === nameKey(t)) ? list : [...list, t];
};
export const clubNote = (name: string) => `club:${nameKey(name)}`;
export const playerNote = (tag: string) => `player:${nameKey(tag)}`;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const text = (v: unknown) => (typeof v === 'string' ? v : '');
const score = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 100;

const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1000;
function readLine(v: unknown): PlayerLine | null {
  if (!isObject(v) || !text(v.tag).trim() || (v.side !== 'us' && v.side !== 'them')) return null;
  return {
    tag: text(v.tag).trim(), side: v.side, position: text(v.position), goals: whole(v.goals) ? v.goals : 0, assists: whole(v.assists) ? v.assists : 0,
    saves: whole(v.saves) ? v.saves : null, savePct: typeof v.savePct === 'number' && v.savePct >= 0 && v.savePct <= 1 ? v.savePct : null,
  };
}

function readResult(v: unknown, club: string): SavedResult | null {
  if (!isObject(v) || typeof v.id !== 'string' || !text(v.opponentName).trim()) return null;
  if (!score(v.us) || !score(v.them) || v.us === v.them || !Number.isFinite(v.playedAt)) return null;
  return {
    id: v.id, club: typeof v.club === 'string' ? v.club : club, opponentName: text(v.opponentName).trim(), us: v.us, them: v.them,
    playedAt: v.playedAt as number, overtime: v.overtime === true, note: text(v.note), players: strings(v.players),
    lines: (Array.isArray(v.lines) ? v.lines : []).map(readLine).filter((l) => l !== null),
    own: v.own !== false, shared: typeof v.shared === 'string' ? v.shared : null,
  };
}

/** Version 1 came with made-up clubs, which had ids. Results and notes about them are dropped; everything typed by hand stays. */
function fromVersion1(v: Record<string, unknown>): Record<string, unknown> {
  const mine = isObject(v.myClub) ? v.myClub : {};
  const real = (Array.isArray(v.results) ? v.results : []).filter((r) => isObject(r) && typeof r.clubId !== 'string');
  const notes = Object.entries(isObject(v.notes) ? v.notes : {}).filter(([k]) => !/^club:s\d+$/.test(k))
    .map(([k, t]) => [k.replace(/^club:name:/, 'club:'), t]);
  const club = typeof mine.id === 'string' ? '' : text(mine.name);
  return { ...v, version: 2, club, results: real, notes: Object.fromEntries(notes), onboarded: !!club || real.length > 0 };
}

/** Reads stored or imported JSON. Throws on anything that isn't this app's data. */
export function parseData(json: string): AppData {
  let v: unknown = JSON.parse(json);
  if (isObject(v) && v.version === 1) v = fromVersion1(v);
  if (!isObject(v) || v.version !== 2 || !Array.isArray(v.results)) throw new Error('This is not a Lobby Scout backup.');
  const club = text(v.club);
  return {
    version: 2, club, onboarded: v.onboarded === true, me: text(v.me), teammates: strings(v.teammates), teamAsked: v.teamAsked === true,
    current: isObject(v.current) && text(v.current.name) && typeof v.current.at === 'number'
      ? { name: text(v.current.name), players: strings(v.current.players), at: v.current.at } : null,
    results: v.results.map((r) => readResult(r, club)).filter((r): r is SavedResult => r !== null),
    notes: isObject(v.notes) ? Object.fromEntries(Object.entries(v.notes).filter((e): e is [string, string] => typeof e[1] === 'string')) : {},
    look: v.look === 'light' || v.look === 'dark' ? v.look : 'auto',
    sharing: v.sharing === 'on' || v.sharing === 'off' ? v.sharing : 'unasked',
    toUnshare: strings(v.toUnshare),
  };
}

/** What a backup file contains. Sharing is each person's own choice, so it isn't passed on. */
export const backupOf = (d: AppData): AppData => ({ ...d, sharing: 'unasked', toUnshare: [], current: null, results: d.results.map((r) => ({ ...r, shared: null })) });

/** Adds a teammate's backup to ours. Ours wins when both have the same match, also if each of us saved it from the score screen; differing notes are both kept. */
export function mergeData(ours: AppData, theirs: AppData): AppData {
  const have = new Set(ours.results.map((r) => r.id));
  const notes = { ...theirs.notes, ...ours.notes };
  for (const [k, t] of Object.entries(theirs.notes)) {
    const mine = ours.notes[k];
    if (mine && !mine.includes(t)) notes[k] = `${mine}\n${t}`;
  }
  return {
    ...ours, notes, club: ours.club.trim() ? ours.club : theirs.club,
    // Whoever sent the file is a teammate too.
    teammates: [...theirs.teammates, theirs.me].reduce(addTag, ours.teammates).filter((t) => nameKey(t) !== nameKey(ours.me)),
    results: [...ours.results, ...theirs.results.filter((r) => !have.has(r.id) && !ours.results.some((o) => sameMatch(o, r))).map((r) => ({ ...r, own: false, shared: null }))],
  };
}

export const saveResult = (d: AppData, r: SavedResult): AppData => ({
  // `shared` comes from the stored copy, because an upload may have finished while the form was open.
  ...d, current: d.current && nameKey(d.current.name) === nameKey(r.opponentName) ? null : d.current,
  results: d.results.some((x) => x.id === r.id) ? d.results.map((x) => (x.id === r.id ? { ...r, shared: x.shared } : x)) : [...d.results, r],
});
const GAME_NIGHT = 3 * 3_600_000;
/** The club being played, or null once it's too long ago to still be true. */
export const playingNow = (d: AppData, now = Date.now()) => (d.current && now - d.current.at < GAME_NIGHT ? d.current : null);

export function deleteResult(d: AppData, id: string): AppData {
  const gone = d.results.find((r) => r.id === id);
  return { ...d, results: d.results.filter((r) => r.id !== id), toUnshare: gone?.shared ? [...d.toUnshare, id] : d.toUnshare };
}
