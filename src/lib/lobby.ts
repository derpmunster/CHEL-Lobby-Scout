/** Turns text read from a lobby photo into gamertags and a club name. Pure, so it can be tested without a phone. */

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
  'ready', 'notready', 'lobby', 'home', 'away', 'vs', 'back', 'select', 'options', 'invite', 'dressingroom',
  'center', 'centre', 'goalie', 'leftwing', 'rightwing', 'leftdefense', 'rightdefense', 'waiting', 'searching',
  'loadout', 'level', 'division', 'club', 'clubs', 'record', 'eashl', 'worldofchel', 'threes', 'sixes', 'cpu', 'open',
].map(fold));

const looksLikeTag = (s: string) => /^[A-Za-z][A-Za-z0-9_-]{2,15}$/.test(s) && !UI_WORDS.has(fold(s));

export interface LobbyRead { tags: string[]; unsure: string[]; clubName: string | null }

export function readLobby(lines: string[], knownTags: string[], knownClubs: string[], teammates: string[], myClub = ''): LobbyRead {
  const own = new Set(teammates.map((t) => t.toLowerCase()));
  const tags = new Set<string>();
  const unsure = new Set<string>();
  let clubName: string | null = null;
  for (const raw of lines.flatMap((l) => l.split(/\r?\n/))) {
    const line = raw.trim();
    if (!line) continue;
    const club = closest(line, knownClubs);
    if (club) { if (club.toLowerCase() !== myClub.trim().toLowerCase()) clubName ??= club; continue; }
    // A row can hold several things, such as "LW SnipeLahti88 A+", so try the whole line, then each word.
    const whole = closest(line, knownTags) ?? closest(line, teammates);
    for (const part of whole ? [whole] : line.split(/\s+/)) {
      if (closest(part, teammates)) continue;
      const tag = closest(part, knownTags);
      if (tag) { if (!own.has(tag.toLowerCase())) tags.add(tag); }
      else if (looksLikeTag(part)) unsure.add(part);
    }
  }
  return { tags: [...tags], unsure: [...unsure], clubName };
}

/** The club most of the scanned players belong to. Needs two players, so one matchmade player can't decide it. */
export function likelyClub(clubIds: (string | null)[], myClubId: string | null): string | null {
  const count = new Map<string, number>();
  for (const id of clubIds) if (id && id !== myClubId) count.set(id, (count.get(id) ?? 0) + 1);
  const [first, second] = [...count].sort((a, b) => b[1] - a[1]);
  return first && first[1] >= 2 && first[1] !== second?.[1] ? first[0] : null;
}
