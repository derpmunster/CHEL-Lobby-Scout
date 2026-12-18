import type { AppData, SavedResult } from './types';

export const emptyData = (): AppData => ({
  version: 1, onboarded: false, myClub: { id: null, name: '' }, teammates: [], results: [], notes: {}, seenClubs: [], seenPlayers: [], scans: [],
});

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];
/** Adds a gamertag unless it's empty or already there in any casing. */
export const addTag = (list: string[], tag: string) => {
  const t = tag.trim();
  return !t || list.some((x) => x.toLowerCase() === t.toLowerCase()) ? list : [...list, t];
};
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const score = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 100;

function readResult(v: unknown): SavedResult | null {
  if (!isObject(v) || typeof v.id !== 'string' || typeof v.opponentName !== 'string') return null;
  if (!score(v.us) || !score(v.them) || v.us === v.them || !Number.isFinite(v.playedAt)) return null;
  return {
    id: v.id, opponentName: v.opponentName, us: v.us, them: v.them, playedAt: v.playedAt as number,
    clubId: typeof v.clubId === 'string' ? v.clubId : null, overtime: v.overtime === true,
    note: typeof v.note === 'string' ? v.note : '',
  };
}

/** Reads stored or imported JSON. Throws on anything that isn't this app's data. */
export function parseData(text: string): AppData {
  const v: unknown = JSON.parse(text);
  if (!isObject(v) || v.version !== 1 || !Array.isArray(v.results)) throw new Error('This is not a Lobby Scout backup.');
  const club = isObject(v.myClub) ? v.myClub : {};
  return {
    version: 1,
    // Data saved before setup existed has no flag. Anyone with a club or results is past setup.
    onboarded: typeof v.onboarded === 'boolean' ? v.onboarded : !!club.name || v.results.length > 0,
    myClub: { id: typeof club.id === 'string' ? club.id : null, name: typeof club.name === 'string' ? club.name : '' },
    teammates: strings(v.teammates), seenClubs: strings(v.seenClubs), seenPlayers: strings(v.seenPlayers),
    results: v.results.map(readResult).filter((r): r is SavedResult => r !== null),
    notes: isObject(v.notes) ? Object.fromEntries(Object.entries(v.notes).filter((e): e is [string, string] => typeof e[1] === 'string')) : {},
    scans: Array.isArray(v.scans)
      ? v.scans.filter(isObject).filter((s) => typeof s.id === 'string' && typeof s.at === 'number')
          .map((s) => ({ id: s.id as string, at: s.at as number, clubId: typeof s.clubId === 'string' ? s.clubId : null, tags: strings(s.tags) }))
      : [],
  };
}

/** Adds a teammate's backup to ours. Ours wins when both have the same result; differing notes are both kept. */
export function mergeData(ours: AppData, theirs: AppData): AppData {
  const have = new Set(ours.results.map((r) => r.id));
  const notes = { ...theirs.notes, ...ours.notes };
  for (const [k, text] of Object.entries(theirs.notes)) {
    const mine = ours.notes[k];
    if (mine && !mine.includes(text)) notes[k] = `${mine}\n${text}`;
  }
  return {
    ...ours, notes,
    myClub: ours.myClub.name ? ours.myClub : theirs.myClub,
    teammates: union(ours.teammates, theirs.teammates),
    results: [...ours.results, ...theirs.results.filter((r) => !have.has(r.id))],
    seenClubs: union(ours.seenClubs, theirs.seenClubs), seenPlayers: union(ours.seenPlayers, theirs.seenPlayers),
  };
}
