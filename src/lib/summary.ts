/**
 * Reads the "Player Summary" screen shown after a match: both scores and every player's line.
 * Works in two passes. The first finds the table headers and gamertags, which show how the photo is tilted.
 * The second reads each number again at the exact spot it must be in, see `layout` and `finish`.
 */
import { closest, distance, fold } from './lobby';
import type { Box, Page, PlayerLine, Word } from './types';

export interface SummarySide { short: string; score: number | null; lines: Omit<PlayerLine, 'side'>[] }
export interface Summary { left: SummarySide; right: SummarySide; /** False if a number was unclear or the goals don't add up. */ sure: boolean }
type Side = 'left' | 'right';
interface Point { x: number; y: number }

// Where things are on a 1920 x 1080 screen. Photos are mapped onto this with the headers found in them.
const TOP = 428;
const BOTTOM = 857;
const SHIFT = { left: 0, right: 938 };
const HEADS = { GAMERTAG: 303, RANK: 538, POS: 626 } as const;
const TAG_LEFT = 255;
const ROW = 34;
const COLUMNS = {
  pos: { head: 'POS', headAt: 626, at: 625, width: 56 }, goals: { head: 'G', headAt: 775, at: 768, width: 44 }, assists: { head: 'A', headAt: 824, at: 828, width: 42 },
  saves: { head: 'SV', headAt: 769, at: 767, width: 46 }, rate: { head: 'SV%', headAt: 839, at: 828, width: 80 },
} as const;
type Column = keyof typeof COLUMNS;
type Head = keyof typeof HEADS;

type Matrix = number[];
const apply = (m: Matrix, { x, y }: Point): Point => {
  const d = m[6] * x + m[7] * y + 1;
  return { x: (m[0] * x + m[1] * y + m[2]) / d, y: (m[3] * x + m[4] * y + m[5]) / d };
};
/** The perspective change that takes four points to four others. */
function perspective(from: Point[], to: Point[]): Matrix | null {
  const rows = from.flatMap(({ x, y }, i) => [[x, y, 1, 0, 0, 0, -to[i].x * x, -to[i].x * y, to[i].x], [0, 0, 0, x, y, 1, -to[i].y * x, -to[i].y * y, to[i].y]]);
  for (let c = 0; c < 8; c++) {
    const p = rows.slice(c).reduce((best, _, i) => (Math.abs(rows[c + i][c]) > Math.abs(rows[best][c]) ? c + i : best), c);
    if (Math.abs(rows[p][c]) < 1e-9) return null;
    [rows[c], rows[p]] = [rows[p], rows[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = rows[r][c] / rows[c][c]; for (let k = c; k < 9; k++) rows[r][k] -= f * rows[c][k]; }
  }
  return rows.map((r, i) => r[8] / r[i]);
}

interface Found { head: Head; side: Side; word: Word }
/** Splits one line of headers into the left and right table: the order starts over where the right one begins. */
function sides(line: { head: Head; word: Word; u: number }[]): Found[] {
  const order = Object.keys(HEADS);
  let side: Side = 'left';
  let last = -1;
  return [...line].sort((a, b) => a.u - b.u).map(({ head, word }) => {
    const i = order.indexOf(head);
    if (i <= last) side = 'right';
    last = i;
    return { head, side, word };
  });
}
/** How the photo maps to the screen and back, or null if the tables can't be found. */
function locate(words: Word[]): { toScreen: Matrix; toPhoto: Matrix } | null {
  const heads = words.flatMap((word) => {
    const t = fold(word.text);
    const head = t.length > 5 ? (distance(t, fold('GAMERTAG')) <= 3 ? 'GAMERTAG' as const : null) : t === fold('RANK') ? 'RANK' as const : t === fold('POS') ? 'POS' as const : null;
    return head ? [{ head, word }] : [];
  });
  if (heads.length < 3) return null;
  const tilt = heads.map((h) => h.word.angle).sort((a, b) => a - b)[heads.length >> 1];
  const placed = heads.map((h) => ({ ...h, u: h.word.x * Math.cos(tilt) + h.word.y * Math.sin(tilt), v: h.word.y * Math.cos(tilt) - h.word.x * Math.sin(tilt) })).sort((a, b) => a.v - b.v);
  const span = Math.max(...placed.map((h) => h.u)) - Math.min(...placed.map((h) => h.u));
  const gaps = placed.slice(1).map((h, i) => h.v - placed[i].v);
  const widest = gaps.indexOf(Math.max(...gaps));
  const split = gaps[widest] > span * 0.18 ? widest + 1 : placed.length;
  const top = sides(placed.slice(0, split));
  const bottom = sides(placed.slice(split));
  const at = (f: { head: Head; side: Side }) => HEADS[f.head] + SHIFT[f.side];
  const photo: Point[] = [];
  const screen: Point[] = [];
  const both = top.flatMap((t) => { const b = bottom.find((x) => x.head === t.head && x.side === t.side); return b ? [{ t, b }] : []; }).sort((a, b) => at(a.t) - at(b.t));
  const first = both[0];
  const last = both[both.length - 1];
  if (first && at(last.t) - at(first.t) > 600) {
    for (const { t, b } of [first, last]) { photo.push(t.word, b.word); screen.push({ x: at(t), y: TOP }, { x: at(b), y: BOTTOM }); }
  } else {
    // Only one line of headers is readable. That's enough for a straight picture.
    const line = [top, bottom].map((l) => [...l].sort((a, b) => at(a) - at(b))).sort((a, b) => b.length - a.length)[0];
    const a = line[0];
    const z = line[line.length - 1];
    if (!a || at(z) - at(a) < 600) return null;
    const y = line[0] && bottom.includes(line[0]) ? BOTTOM : TOP;
    const k = 1 / (at(z) - at(a));
    const dx = (z.word.x - a.word.x) * k, dy = (z.word.y - a.word.y) * k;
    for (const [w, x] of [[a.word, at(a)], [z.word, at(z)]] as const) for (const down of [0, 300]) { photo.push({ x: w.x - dy * down, y: w.y + dx * down }); screen.push({ x, y: y + down }); }
  }
  const toScreen = perspective(photo, screen);
  const toPhoto = perspective(screen, photo);
  return toScreen && toPhoto ? { toScreen, toPhoto } : null;
}

interface Row { side: Side; goalie: boolean; tag: string }
/** A spot to read again, with what the first pass saw there. */
interface Cell { of: Row | Side; column: Column | 'score'; seen: string; box: Box }
export interface Layout { rows: Row[]; cells: Cell[] }

/** First pass: finds the rows, and the boxes to read again. Null if this isn't the Player Summary screen, or it's unreadable. */
export function layout(page: Page): Layout | null {
  const map = locate(page.words);
  if (!map) return null;
  const words = page.words.map((w) => {
    const dx = (Math.cos(w.angle) * w.w) / 2, dy = (Math.sin(w.angle) * w.w) / 2;
    const { x, y } = apply(map.toScreen, w);
    return { text: w.text, x, y, x0: apply(map.toScreen, { x: w.x - dx, y: w.y - dy }).x, x1: apply(map.toScreen, { x: w.x + dx, y: w.y + dy }).x };
  });
  const box = (x: number, y: number, w: number, h: number): Box => {
    const at = (px: number, py: number) => apply(map.toPhoto, { x: px, y: py });
    const c = at(x, y), l = at(x - w / 2, y), r = at(x + w / 2, y), t = at(x, y - h / 2), b = at(x, y + h / 2);
    return { x: c.x, y: c.y, w: Math.hypot(r.x - l.x, r.y - l.y), h: Math.hypot(b.x - t.x, b.y - t.y), angle: Math.atan2(r.y - l.y, r.x - l.x) };
  };
  const rows: Row[] = [];
  const cells: Cell[] = [];
  for (const side of ['left', 'right'] as const) {
    const shift = SHIFT[side];
    const column = (name: Column, headY: number) => {
      const c = COLUMNS[name];
      const head = words.find((w) => w.text.toUpperCase() === c.head && Math.abs(w.y - headY) < 20 && Math.abs(w.x - shift - c.headAt) < 30);
      return c.at + shift + (head ? head.x - shift - c.headAt : 0);
    };
    const tags = words.filter((w) => w.x0 > TAG_LEFT + shift - 22 && w.x1 < HEADS.RANK + shift - 14 && w.y > TOP + 22 && w.y < BOTTOM + 90 && Math.abs(w.y - BOTTOM) > 18 && /[a-z0-9]/i.test(w.text));
    const lines: (typeof tags)[] = [];
    for (const w of [...tags].sort((a, b) => a.y - b.y)) {
      const line = lines.find((l) => Math.abs(l[0].y - w.y) < 18);
      if (line) line.push(w); else lines.push([w]);
    }
    for (const line of lines) {
      const tag = line.sort((a, b) => a.x0 - b.x0).map((w) => w.text).join(' ').trim().replace(/\./g, '_'); // Gamertags never hold a dot, but a faint _ can look like one.
      const start = line[0].x0 - shift - TAG_LEFT;
      if (Math.abs(start) > 22 || tag.length < 3 || /^cpu$/i.test(tag)) continue;
      const y = line[0].y;
      const goalie = y > BOTTOM;
      const row: Row = { side, goalie, tag };
      rows.push(row);
      for (const name of (goalie ? ['saves', 'rate'] : ['pos', 'goals', 'assists']) as Column[]) {
        const x = column(name, goalie ? BOTTOM : TOP);
        const half = COLUMNS[name].width / 2;
        // Neighbouring numbers can run together. Only a goalie's can be pulled apart again.
        const seen = words.filter((w) => Math.abs(w.y - y) < 14 && w.x0 < x + half && w.x1 > x - half && (goalie || (w.x0 > x - half - 12 && w.x1 < x + half + 12))).map((w) => w.text).join('');
        cells.push({ of: row, column: name, seen, box: box(x, y, COLUMNS[name].width, ROW) });
      }
    }
    // The big score sits nearest the middle, with the club's short name beside it: "NR 5" and "3 BM".
    const big = words.filter((w) => Math.abs(w.y - 305) < 40 && (side === 'left' ? w.x > 450 && w.x1 < 900 : w.x0 > 1030 && w.x < 1470)).sort((a, b) => a.x - b.x).map((w) => w.text).join(' ').trim();
    cells.push({ of: side, column: 'score', seen: big, box: box(side === 'left' ? 788 : 1136, 305, 84, 118) });
  }
  return rows.length ? { rows, cells } : null;
}

/** Letters that are easily read where a digit must be. */
const DIGITS: Record<string, string> = { O: '0', o: '0', D: '0', Q: '0', I: '1', l: '1', '|': '1', '!': '1', i: '1', Z: '2', z: '2', S: '5', s: '5', B: '8' };
const digits = (s: string) => [...s].map((c) => DIGITS[c] ?? c).join('').replace(/\D/g, '');
const count = (s: string) => { const d = digits(s); return d && d.length <= 2 ? Number(d) : null; };
/** A goalie's numbers often run together, as in "23,038120.800": points, then saves, then the save percentage. */
function goalie(seen: string): { saves: number | null; rate: number | null } {
  const m = /^(?:\d{1,3}[.,]\d{3})?\D*(\d{1,2})?\D*([01])[.,](\d{3})$/.exec([...seen.replace(/\s+/g, '')].map((c) => DIGITS[c] ?? c).join(''));
  return { saves: m?.[1] ? Number(m[1]) : null, rate: m ? Number(`${m[2]}.${m[3]}`) : null };
}
const POSITIONS = ['C', 'LW', 'RW', 'LD', 'RD'];
function position(s: string): string {
  const t = s.toUpperCase().replace(/[^A-Z0]/g, '').replace(/[0OQ]$/, 'D').replace(/^I/, 'L');
  return POSITIONS.includes(t) ? t : '';
}
/** The score and short name in "NR5" or "3BM". A short name can hold digits too, so the players' goals settle it. */
function splitBanner({ seen, cell }: { seen: string; cell: string }, side: Side, goals: number): { score: number | null; short: string } {
  const t = seen.replace(/\s+/g, '');
  const options = [1, 2].map((n) => (side === 'left' ? [t.slice(-n), t.slice(0, -n)] : [t.slice(0, n), t.slice(n)]))
    .filter(([s]) => s && [...s].every((c) => /\d/.test(c) || DIGITS[c])).map(([s, short]) => ({ score: Number(digits(s)), short }));
  const alone = count(cell);
  return options.find((o) => o.score === goals) ?? options.find((o) => o.score === alone) ?? options[0] ?? { score: alone, short: '' };
}

/** Second pass: `texts` is what was read in the box of each cell, in the same order. Null if too little was readable. */
export function finish({ rows, cells }: Layout, texts: string[]): Summary | null {
  let sure = true;
  let unread = 0;
  const get = (of: Row | Side, column: Cell['column']) => {
    const i = cells.findIndex((c) => c.of === of && c.column === column);
    return { cell: texts[i] ?? '', seen: cells[i]?.seen ?? '' };
  };
  /** Both readings of a number, the closer one first. */
  const number = (row: Row, column: Column): number[] => {
    const { cell, seen } = get(row, column);
    const found = [...new Set([count(cell), count(seen)])].filter((n) => n !== null);
    if (!found.length) { unread++; sure = false; }
    return found.length ? found : [0];
  };
  const side = (name: Side): SummarySide => {
    const mine = rows.filter((r) => r.side === name);
    const skaters = mine.filter((r) => !r.goalie);
    const goals = skaters.map((r) => number(r, 'goals'));
    const banner = get(name, 'score');
    const total = () => goals.reduce((n, g) => n + g[0], 0);
    let { score, short } = splitBanner(banner, name, total());
    // Where the two readings differ, take the one that makes the goals add up to the score.
    if (score !== total()) {
      const fix = goals.find((g) => g.length > 1 && total() - g[0] + g[1] === score);
      if (fix) fix.reverse();
    }
    if (score === null || score !== total()) sure = false;
    return {
      short, score,
      lines: mine.map((row) => {
        if (row.goalie) {
          const rate = get(row, 'rate');
          const together = goalie(rate.seen);
          const pct = goalie(rate.cell).rate ?? together.rate;
          const savePct = pct !== null && pct <= 1 ? pct : null;
          // The percentage shows which reading of the saves is right. One goal may have gone into an empty net.
          const against = count(get(name === 'left' ? 'right' : 'left', 'score').cell) ?? 0;
          const options = [count(get(row, 'saves').cell), together.saves].filter((n) => n !== null);
          const fits = (n: number) => savePct !== null && [against, against - 1].some((g) => n + g > 0 && Math.abs(n / (n + g) - savePct) < 0.006);
          const possible = Array.from({ length: 100 }, (_, n) => n).filter((n) => savePct !== null && n + against > 0 && Math.abs(n / (n + against) - savePct) < 0.006);
          return { tag: row.tag, position: 'G', goals: 0, assists: 0, saves: options.find(fits) ?? (possible.length === 1 ? possible[0] : options[0] ?? null), savePct };
        }
        const assists = number(row, 'assists');
        if (assists.length > 1) sure = false;
        return { tag: row.tag, position: position(get(row, 'pos').cell), goals: goals[skaters.indexOf(row)][0], assists: assists[0], saves: null, savePct: null };
      }),
    };
  };
  const left = side('left');
  const right = side('right');
  return unread > rows.length / 2 ? null : { left, right, sure };
}

/** Which side is the user's: the one with their own or their teammates' gamertags. Null if that doesn't settle it. */
export function ourSide(summary: Summary, ourTags: string[]): Side | null {
  const known = (s: SummarySide) => s.lines.filter((l) => closest(l.tag, ourTags)).length;
  const [l, r] = [known(summary.left), known(summary.right)];
  return l === r ? null : l > r ? 'left' : 'right';
}
