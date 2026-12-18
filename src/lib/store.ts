import { nameKey } from './analysis';
import type { AppData, SavedResult } from './types';

export const emptyData = (): AppData => ({
  version: 2, onboarded: false, club: '', teammates: [], results: [], notes: {}, sharing: 'unasked', toUnshare: [],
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

function readResult(v: unknown, club: string): SavedResult | null {
  if (!isObject(v) || typeof v.id !== 'string' || !text(v.opponentName).trim()) return null;
  if (!score(v.us) || !score(v.them) || v.us === v.them || !Number.isFinite(v.playedAt)) return null;
  return {
    id: v.id, club: typeof v.club === 'string' ? v.club : club, opponentName: text(v.opponentName).trim(), us: v.us, them: v.them,
    playedAt: v.playedAt as number, overtime: v.overtime === true, note: text(v.note), players: strings(v.players),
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
    version: 2, club, onboarded: v.onboarded === true, teammates: strings(v.teammates),
    results: v.results.map((r) => readResult(r, club)).filter((r): r is SavedResult => r !== null),
    notes: isObject(v.notes) ? Object.fromEntries(Object.entries(v.notes).filter((e): e is [string, string] => typeof e[1] === 'string')) : {},
    sharing: v.sharing === 'on' || v.sharing === 'off' ? v.sharing : 'unasked',
    toUnshare: strings(v.toUnshare),
  };
}

/** What a backup file contains. Sharing is each person's own choice, so it isn't passed on. */
export const backupOf = (d: AppData): AppData => ({ ...d, sharing: 'unasked', toUnshare: [], results: d.results.map((r) => ({ ...r, shared: null })) });

/** Adds a teammate's backup to ours. Ours wins when both have the same match; differing notes are both kept. */
export function mergeData(ours: AppData, theirs: AppData): AppData {
  const have = new Set(ours.results.map((r) => r.id));
  const notes = { ...theirs.notes, ...ours.notes };
  for (const [k, t] of Object.entries(theirs.notes)) {
    const mine = ours.notes[k];
    if (mine && !mine.includes(t)) notes[k] = `${mine}\n${t}`;
  }
  return {
    ...ours, notes, club: ours.club.trim() ? ours.club : theirs.club,
    teammates: theirs.teammates.reduce(addTag, ours.teammates),
    results: [...ours.results, ...theirs.results.filter((r) => !have.has(r.id)).map((r) => ({ ...r, own: false, shared: null }))],
  };
}

export const saveResult = (d: AppData, r: SavedResult): AppData => ({
  // `shared` comes from the stored copy, because an upload may have finished while the form was open.
  ...d, results: d.results.some((x) => x.id === r.id) ? d.results.map((x) => (x.id === r.id ? { ...r, shared: x.shared } : x)) : [...d.results, r],
});
export function deleteResult(d: AppData, id: string): AppData {
  const gone = d.results.find((r) => r.id === id);
  return { ...d, results: d.results.filter((r) => r.id !== id), toUnshare: gone?.shared ? [...d.toUnshare, id] : d.toUnshare };
}
