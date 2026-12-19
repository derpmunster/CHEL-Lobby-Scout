/** Turns text read from a lobby photo into gamertags and a club name. Pure, so it can be tested without a phone. */
import type { Page } from './types';

const CONFUSED: Record<string, string> = { '0': 'o', '1': 'l', i: 'l', '|': 'l', '5': 's', '8': 'b', '2': 'z', '6': 'g' };
/** Characters that photos of a screen commonly mix up collapse to one form. */
export const fold = (s: string) => s.toLowerCase().replace(/[^a-z0-9|]/g, '').replace(/[01i|5826]/g, (c) => CONFUSED[c]);

export function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/** Closest known name, or null when nothing is near enough or two names tie. */
export function closest(text: string, known: string[]): string | null {
  const exact = known.find((k) => k.toLowerCase() === text.trim().toLowerCase());
  if (exact) return exact;
  const t = fold(text);
  if (t.length < 3) return null;
  const ranked = known.map((k) => ({ k, d: distance(t, fold(k)) })).sort((a, b) => a.d - b.d);
  const [best, second] = ranked;
  if (!best || best.d > Math.max(1, Math.floor(t.length / 6))) return null;
  return second && second.d === best.d ? null : best.k;
}

const UI_WORDS = new Set([
  'ready', 'notready', 'lobby', 'home', 'away', 'back', 'select', 'options', 'invite', 'dressingroom', 'sports', 'world', 'sniper', 'playmaker', 'butterfly', 'hybrid',
  'center', 'centre', 'goalie', 'leftwing', 'rightwing', 'leftdefense', 'rightdefense', 'waiting', 'searching', 'grinder', 'dangler', 'good',
  'loadout', 'level', 'division', 'club', 'clubs', 'record', 'eashl', 'worldofchel', 'threes', 'sixes', 'cpu', 'open', 'chel',
].map(fold));
const looksLikeTag = (s: string) => /^[A-Za-z][A-Za-z0-9_-]{3,15}$/.test(s) && !/^(lvl|p\d)/i.test(s) && !UI_WORDS.has(fold(s));

/** Lobby slots from top to bottom. */
const LABELS = ['C', 'LW', 'RW', 'LD', 'RD', 'G'];
/** Which slot a position label belongs to, or -1. "LO" is LD with a worn D. */
const slot = (s: string) => LABELS.indexOf(s.toUpperCase().replace(/[^A-Z0]/g, '').replace(/[O0]$/, 'D'));

export interface LobbyRead { tags: string[]; /** Words that could be gamertags, if the screen isn't laid out as expected. */ unsure: string[]; clubName: string | null }

/**
 * Finds the opponents in a lobby photo. Each team has a column of position labels, with the gamertag just above and beside
 * each one and the club's name in large letters on top. Our team is on the left, unless teammates' gamertags say otherwise.
 */
export function readLobby(page: Page, ours: string[], knownTags: string[], knownClubs: string[], myClub = ''): LobbyRead {
  const tilts = page.words.filter((w) => w.w > w.h * 3).map((w) => w.angle).sort((a, b) => a - b);
  const tilt = tilts[tilts.length >> 1] ?? 0;
  const words = page.words.map((w) => ({ text: w.text.trim(), h: w.h, w: w.w, x: w.x * Math.cos(tilt) + w.y * Math.sin(tilt), y: w.y * Math.cos(tilt) - w.x * Math.sin(tilt) }));
  const xs = words.map((w) => w.x);
  const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
  const wide = Math.max(...xs) - Math.min(...xs);

  const team = (right: boolean): { tags: string[]; clubName: string | null } => {
    const side = words.filter((w) => w.x > middle === right);
    const found = side.filter((w) => slot(w.text) >= 0);
    // The labels form a column. Other short words elsewhere don't count.
    const columns = found.map((a) => found.filter((b) => Math.abs(a.x - b.x) < wide * 0.04));
    const labels = (columns.sort((a, b) => b.length - a.length)[0] ?? []).sort((a, b) => a.y - b.y);
    if (labels.length < 3) return { tags: [], clubName: null };
    const gaps = labels.slice(1).map((l, i) => l.y - labels[i].y).sort((a, b) => a - b);
    const row = gaps[gaps.length >> 1];
    const tags = labels.flatMap((l) => {
      // On the left the label comes first; on the right it comes last.
      const near = side.filter((w) => w.y < l.y - row * 0.12 && w.y > l.y - row * 0.55 && Math.abs(w.x - l.x) > row * 0.8 && Math.abs(w.x - l.x) < row * 4.5
        && w.text.replace(/[^a-z0-9]/gi, '').length > 2 && !/^(ready|cpu|not ready|lvl.*|p\d ?lvl.*|\W*\d+\W*)$/i.test(w.text));
      const best = near.sort((a, b) => b.w - a.w)[0];
      return best ? [best.text.replace(/\./g, '_')] : [];
    });
    // The club's name is a little over one slot above the first slot.
    const top = labels[0].y - row * (slot(labels[0].text) + 1.2);
    const title = side.filter((w) => Math.abs(w.y - top) < row * 0.45 && w.text.length > 1).sort((a, b) => b.w - a.w)[0];
    return { tags, clubName: title?.text ?? null };
  };
  const sides = [team(false), team(true)];
  const known = (t: { tags: string[] }) => t.tags.filter((x) => closest(x, ours)).length;
  const theirs = known(sides[1]) > known(sides[0]) ? sides[0] : sides[1];
  const club = theirs.clubName && (closest(theirs.clubName, knownClubs) ?? theirs.clubName);
  const unsure = theirs.tags.length ? [] : words.flatMap((w) => w.text.split(/\s+/)).filter((t) => looksLikeTag(t) && !closest(t, ours));
  return {
    unsure: [...new Set(unsure)],
    tags: [...new Set(theirs.tags.filter((t) => !closest(t, ours)).map((t) => closest(t, knownTags) ?? t))],
    clubName: club && club.toLowerCase() !== myClub.trim().toLowerCase() ? club : null,
  };
}

/** The club most of the scanned players were last met with. Needs two players, so one matchmade player can't decide it. */
export function likelyClub(clubs: (string | null)[]): string | null {
  const count = new Map<string, { name: string; n: number }>();
  for (const name of clubs) if (name) { const k = name.toLowerCase(); count.set(k, { name: count.get(k)?.name ?? name, n: (count.get(k)?.n ?? 0) + 1 }); }
  const [first, second] = [...count.values()].sort((a, b) => b.n - a.n);
  return first && first.n >= 2 && first.n !== second?.n ? first.name : null;
}
