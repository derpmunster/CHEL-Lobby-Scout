import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readLobby } from '../src/lib/lobby';
import { finish, layout, ourSide } from '../src/lib/summary';
import type { Box, Page, Word } from '../src/lib/types';

/** Places text on a 1920 x 1080 screen, then looks at it the way a camera would. */
type Piece = [text: string, x: number, y: number, width?: number, height?: number];
const CHAR = 12;
const straight = (x: number, y: number) => ({ x, y });
/** A photo from the side: tilted, with the far edge smaller. */
const tilted = (x: number, y: number) => { const d = 1 + x * 0.00018 + y * 0.00005; return { x: (0.95 * x + 0.12 * y + 80) / d, y: (-0.09 * x + 0.97 * y + 300) / d }; };
const shoot = (pieces: Piece[], lens: typeof straight): Page => ({
  width: 2000, height: 1500,
  words: pieces.map(([text, x, y, w = text.length * CHAR, h = 26]): Word => {
    const [c, l, r, t, b] = [lens(x, y), lens(x - w / 2, y), lens(x + w / 2, y), lens(x, y - h / 2), lens(x, y + h / 2)];
    return { text, x: c.x, y: c.y, w: Math.hypot(r.x - l.x, r.y - l.y), h: Math.hypot(b.x - t.x, b.y - t.y), angle: Math.atan2(r.y - l.y, r.x - l.x) };
  }),
});
const from = (text: string, left: number, y: number): Piece => [text, left + (text.length * CHAR) / 2, y];

type Team = { banner: string; score: string; skaters: [string, string, string, string][]; goalie: [string, string, string] };
const LEFT: Team = { banner: 'PM4', score: '4', skaters: [['SnipeLahti88', 'LD', '0', '2'], ['x_Toe_x', 'LW', '2', '1'], ['Pate', 'RW', '1', '0'], ['Isoveli-9', 'C', '1', '1'], ['Long_Gamertag_16', 'RD', '0', '0']], goalie: ['Koppi', '17', '0.850'] };
const RIGHT: Team = { banner: '3 OK', score: '3', skaters: [['NewGuy', 'LD', '0', '0'], ['Kalle K', 'C', '3', '0'], ['Mate_2', 'RW', '0', '2']], goalie: ['Tolppa', '12', '0.750'] };

function screen(teams: Team[], change: (p: Piece[]) => Piece[] = (p) => p) {
  const pieces: Piece[] = [['PLAYER RANK', 608, 150], ['PLAYER SUMMARY', 1312, 149], ['NEXT GAME IN: 01:33', 1731, 1010]];
  const spots: { text: string; x: number; y: number }[] = [];
  teams.forEach((t, i) => {
    const dx = i * 938;
    for (const [y, last] of [[428, ['G', 775, 'A', 824]], [857, ['SV', 769, 'SV%', 839]]] as const) {
      pieces.push(['GAMERTAG', 303 + dx, y, 96], ['RANK', 538 + dx, y], ['POS', 626 + dx, y], ['RP', 706 + dx, y], [last[0], last[1] + dx, y], [last[2], last[3] + dx, y]);
    }
    pieces.push([t.banner, i ? 1230 : 704, 305, 230, 110]);
    spots.push({ text: t.score, x: i ? 1136 : 788, y: 305 });
    t.skaters.forEach(([tag, pos, g, a], n) => {
      const y = 478 + n * 65;
      pieces.push(from(tag, 255 + dx, y), [pos, 625 + dx, y], ['23,757', 705 + dx, y], [g, 769 + dx, y], [a, 829 + dx, y]);
      spots.push({ text: pos, x: 625 + dx, y }, { text: g, x: 769 + dx, y }, { text: a, x: 829 + dx, y });
    });
    const [tag, sv, pct] = t.goalie;
    pieces.push(from(tag, 255 + dx, 897), ['G', 625 + dx, 897], [`23,038${sv}${pct}`, 764 + dx, 897, 200]);
    spots.push({ text: sv, x: 767 + dx, y: 897 }, { text: pct, x: 828 + dx, y: 897 });
  });
  return { pieces: change(pieces), spots };
}
/** Answers the second pass with whatever is printed in the middle of each box. */
const look = (spots: { text: string; x: number; y: number }[], lens: typeof straight, boxes: Box[]) => boxes.map((b) => {
  const hit = spots.find((s) => { const p = lens(s.x, s.y); return Math.hypot(p.x - b.x, p.y - b.y) < b.h * 0.45; });
  return hit?.text ?? '';
});
function read(s: ReturnType<typeof screen>, lens = straight, misread: (t: string[]) => string[] = (t) => t) {
  const found = layout(shoot(s.pieces, lens));
  return found && finish(found, misread(look(s.spots, lens, found.cells.map((c) => c.box))));
}

test('the score screen is read in full, straight or from the side', () => {
  for (const lens of [straight, tilted]) {
    const s = read(screen([LEFT, RIGHT]), lens);
    assert.ok(s?.sure);
    assert.deepEqual([s.left.short, s.left.score, s.right.score, s.right.short], ['PM', 4, 3, 'OK']);
    assert.deepEqual(s.left.lines.slice(0, 5).map((l) => [l.tag, l.position, `${l.goals}`, `${l.assists}`]), LEFT.skaters);
    assert.deepEqual(s.right.lines.map((l) => l.tag), ['NewGuy', 'Kalle K', 'Mate_2', 'Tolppa']);
    assert.deepEqual(s.left.lines[5], { tag: 'Koppi', position: 'G', goals: 0, assists: 0, saves: 17, savePct: 0.85 });
  }
});

test('our side is the one with our gamertags', () => {
  const s = read(screen([LEFT, RIGHT]))!;
  assert.equal(ourSide(s, ['snipelahtiBB']), 'left');
  assert.equal(ourSide(s, ['Mate_2', 'NewGuy', 'Pate']), 'right');
  assert.equal(ourSide(s, ['Nobody']), null);
  assert.equal(ourSide(s, []), null);
});

test('goals settle a doubtful number, and the user is told when they don’t add up', () => {
  // The second look sees a 7 where the first saw a 1.
  const swap = (from: string, to: string, nth: number) => (t: string[]) => { let n = 0; return t.map((x) => (x === from && n++ === nth ? to : x)); };
  const s = screen([{ ...LEFT, skaters: [['Pate', 'RW', '1', '0'], ['Isoveli-9', 'C', '3', '1'], ['Third', 'LW', '0', '0']] }, RIGHT]);
  const fixed = read(s, straight, swap('1', '7', 0))!;
  assert.equal(fixed.left.lines[0].goals, 1);
  assert.ok(fixed.sure);
  assert.equal(read(screen([{ ...LEFT, banner: 'PM5', score: '5' }, RIGHT]))!.sure, false);
});

test('a club whose short name ends in a digit keeps its score', () => {
  const s = read(screen([{ ...LEFT, banner: 'B24', score: '4' }, { ...RIGHT, banner: '39ERS' }]))!;
  assert.deepEqual([s.left.short, s.left.score, s.right.score, s.right.short], ['B2', 4, 3, '9ERS']);
});

test('a misread save count is corrected from the save percentage', () => {
  const s = screen([LEFT, RIGHT], (p) => p.map((x) => (x[0] === '23,038170.850' ? ['2303817085', ...x.slice(1)] as Piece : x)));
  assert.equal(read(s, straight, (t) => t.map((x) => (x === '17' ? '7' : x)))!.left.lines[5].saves, 17);
});

test('other screens and unreadable photos are turned down', () => {
  assert.equal(layout(shoot([['PLAYER RANK', 608, 150], ['END OF GAME', 1549, 150], ['3 - 2', 900, 400]], straight)), null);
  assert.equal(layout({ width: 10, height: 10, words: [] }), null);
  assert.equal(read(screen([LEFT, RIGHT], (p) => p.filter((x) => x[1] < 700 || x[2] < 430)), straight, (t) => t.map(() => '')), null);
});

const SLOTS = ['C', 'LW', 'RW', 'LD', 'RD', 'G'];
const lobby = (left: string[], right: string[]): Piece[] => [
  ['THE HOME SIDE', 257, 211, 290, 44], ['PULKKA MAFIA', 1672, 212, 270, 44], ['1 TOKENS AVAILABLE', 1660, 102, 260, 46], ['C', 1364, 225],
  ...SLOTS.flatMap((s, i): Piece[] => {
    const y = 318 + i * 88;
    return [[s, 77, y], [s, 1845, y], from(left[i], 215, y - 28), [right[i], 1700 - right[i].length * 6, y - 28], ['READY', 400, y - 28], ['Puck Moving Defenseman', 300, y], ['Sniper', 1680, y], ['6\'4|228lbs', 1680, y + 24], ['LVL 15', 1778, y + 32]];
  }),
];
const OURS = ['MyMate99', 'Own_Two', 'Own_Three', 'Own_Four', 'Own_Five', 'Own_Six'];
const THEIRS = ['SnipeLahtiBB', 'CPU', 'Kiekko_KaIle', 'New Guy 11', 'xT0eDragon', 'Tolppa'];

test('a lobby photo gives the opponents and their club', () => {
  for (const lens of [straight, tilted]) {
    const r = readLobby(shoot(lobby(OURS, THEIRS), lens), ['MyMate99'], ['SnipeLahti88', 'xToeDragon', 'Kiekko_Kalle'], ['Pulkka Mafia']);
    assert.deepEqual(r, { tags: ['SnipeLahti88', 'Kiekko_Kalle', 'New Guy 11', 'xToeDragon', 'Tolppa'], unsure: [], clubName: 'Pulkka Mafia' });
  }
  // Seen from the other side of the screen, our own names decide.
  assert.deepEqual(readLobby(shoot(lobby(THEIRS, OURS), straight), OURS, [], []).tags, THEIRS.filter((t) => t !== 'CPU'));
});

test('a lobby laid out differently still offers names to pick from', () => {
  const r = readLobby(shoot([['READY', 200, 100], ['SnipeLahti', 200, 200], ['MyMate99', 200, 300], ['Sniper', 900, 200]], straight), ['MyMate99'], [], []);
  assert.deepEqual(r, { tags: [], unsure: ['SnipeLahti'], clubName: null });
});
