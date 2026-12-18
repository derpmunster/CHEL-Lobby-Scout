import assert from 'node:assert/strict';
import { test } from 'node:test';
import { against, clubsMet, lastClubOf, nameKey, recordText, tally } from '../src/lib/analysis';
import { closest, likelyClub, readLobby } from '../src/lib/lobby';
import { sync, toShared, waiting, type Server, type SharedGame } from '../src/lib/sharing';
import { addTag, backupOf, deleteResult, emptyData, mergeData, parseData, saveResult } from '../src/lib/store';
import type { AppData, SavedResult } from '../src/lib/types';

const game = (o: Partial<SavedResult> = {}): SavedResult => ({
  id: 'a', club: 'Us', opponentName: 'Rivals', playedAt: 1e12, us: 2, them: 1, overtime: false, note: 'secret note', players: ['SecretTag'], own: true, shared: null, ...o,
});
const data = (o: Partial<AppData> = {}): AppData => ({ ...emptyData(), club: 'Us', ...o });
const fake = () => {
  const rows = new Map<string, SharedGame>();
  const server: Server = {
    upload: async (g) => g.forEach((x) => rows.set(x.id, x)), remove: async (ids) => ids.forEach((i) => rows.delete(i)),
    removeAll: async () => rows.clear(), clubGames: async () => [],
  };
  return { rows, server };
};

test('records count overtime losses and ignore case and spacing in names', () => {
  const rs = [game({ id: '1' }), game({ id: '2', us: 1, them: 2, overtime: true, opponentName: ' rivals', playedAt: 2e12 }), game({ id: '3', us: 0, them: 4 }), game({ id: '4', opponentName: 'Other' })];
  assert.equal(recordText(tally(against(rs, 'RIVALS '))), '1–1–1');
  assert.deepEqual(clubsMet(rs).map((c) => c.games.length), [3, 1]);
  assert.equal(against(rs, 'rivals')[0].id, '2');
  assert.equal(lastClubOf([game({ opponentName: 'Old' }), game({ opponentName: 'New', playedAt: 2e12 })], 'secrettag'), 'New');
});

test('nothing is uploaded without a yes', async () => {
  for (const sharing of ['unasked', 'off'] as const) {
    const { rows, server } = fake();
    await sync(data({ sharing, results: [game()] }), server);
    assert.equal(rows.size, 0);
  }
});

test('only club names, score, overtime and date leave the phone', () => {
  assert.deepEqual(Object.keys(toShared(game())).sort(), ['club', 'goals_against', 'goals_for', 'id', 'opponent', 'overtime', 'played_at']);
  assert.ok(!/secret/i.test(JSON.stringify(toShared(game()))));
});

test('teammates’ matches, nameless clubs and own-club games are never uploaded', () => {
  const d = data({ sharing: 'on', results: [game({ id: '1', own: false }), game({ id: '2', club: ' ' }), game({ id: '3', opponentName: 'us' }), game({ id: '4' })] });
  assert.deepEqual(waiting(d).map((r) => r.id), ['4']);
});

test('uploads once, again after a shared detail changes, and not for a note', async () => {
  const { rows, server } = fake();
  let d = data({ sharing: 'on', results: [game()] });
  d = (await sync(d, server))(d);
  assert.equal(waiting(d).length, 0);
  d = saveResult(d, game({ note: 'changed' }));
  assert.equal(waiting(d).length, 0);
  d = saveResult(d, game({ us: 5 }));
  assert.equal(waiting(d).length, 1);
  d = (await sync(d, server))(d);
  assert.equal(rows.get('a')!.goals_for, 5);
});

test('deleting a shared match removes it online, even with sharing off or mid-upload', async () => {
  const { rows, server } = fake();
  let d = data({ sharing: 'on', results: [game()] });
  d = (await sync(d, server))(d);
  d = deleteResult({ ...d, sharing: 'off' }, 'a');
  d = (await sync(d, server))(d);
  assert.deepEqual([rows.size, d.toUnshare], [0, []]);

  const before = data({ sharing: 'on', results: [game()] });
  const apply = await sync(before, server);
  assert.deepEqual(apply(deleteResult(before, 'a')).toUnshare, ['a']);
  assert.deepEqual(deleteResult(before, 'a').toUnshare, []);
});

test('version 1 data loses the made-up clubs and keeps what was typed', () => {
  const d = parseData(JSON.stringify({
    version: 1, onboarded: true, myClub: { id: null, name: 'Us' }, teammates: ['Mate'],
    notes: { 'club:s1': 'fake', 'club:name:rivals': 'real', 'player:x': 'note' },
    results: [{ id: 'f', clubId: 's1', opponentName: 'Pulkka Mafia', us: 1, them: 0, playedAt: 1 }, { id: 'r', clubId: null, opponentName: 'Rivals', us: 1, them: 0, playedAt: 1, note: 'n' }],
  }));
  assert.deepEqual(d.results, [game({ id: 'r', us: 1, them: 0, playedAt: 1, note: 'n', players: [] })]);
  assert.deepEqual(d.notes, { 'club:rivals': 'real', 'player:x': 'note' });
  assert.deepEqual([d.club, d.onboarded, d.sharing, d.teammates], ['Us', true, 'unasked', ['Mate']]);
  const sample = parseData(JSON.stringify({ version: 1, onboarded: true, myClub: { id: 's5', name: 'Saucer Pass Society' }, results: [], notes: {} }));
  assert.deepEqual([sample.club, sample.onboarded], ['', false]);
});

test('backups round-trip, carry no sharing choice, and mark a teammate’s matches', () => {
  const mine = data({ sharing: 'on', toUnshare: ['z'], results: [game({ id: '1', shared: 'x' })], notes: { 'club:rivals': 'mine' } });
  assert.deepEqual(parseData(JSON.stringify(mine)), mine);
  const b = backupOf(mine);
  assert.deepEqual([b.sharing, b.toUnshare, b.results[0].shared], ['unasked', [], null]);
  const other = data({ results: [game({ id: '1', us: 7 }), game({ id: '2' })], notes: { 'club:rivals': 'theirs' }, teammates: ['mate'] });
  const m = mergeData({ ...mine, teammates: ['Mate'] }, other);
  assert.deepEqual(m.results.map((r) => [r.id, r.us, r.own]), [['1', 2, true], ['2', 2, false]]);
  assert.deepEqual([m.notes['club:rivals'], m.teammates, m.sharing], ['mine\ntheirs', ['Mate'], 'on']);
  assert.equal(mergeData(m, other).notes['club:rivals'], 'mine\ntheirs');
  assert.throws(() => parseData('{"hello":1}'));
  assert.equal(parseData(JSON.stringify({ ...mine, results: [game({ us: 2, them: 2 })] })).results.length, 0);
});

test('lobby text survives misread characters, UI words and teammates', () => {
  const read = readLobby(['HOME', 'READY', 'LW SnipeLahtiBB', 'xT0eDragon', 'Kiekko_KaIle\nMyMate99', 'Pu1kka Mafia', 'NewGuy_11', 'My Club'],
    ['SnipeLahti88', 'xToeDragon', 'Kiekko_Kalle'], ['Pulkka Mafia', 'My Club'], ['MyMate99'], 'My Club ');
  assert.deepEqual(read, { tags: ['SnipeLahti88', 'xToeDragon', 'Kiekko_Kalle'], unsure: ['NewGuy_11'], clubName: 'Pulkka Mafia' });
  assert.equal(closest('GoalGus', ['GoalGuy', 'GoalGum']), null);
});

test('a club is guessed from two or more players, never from a tie', () => {
  assert.equal(likelyClub(['A', 'a', 'B', null]), 'A');
  assert.equal(likelyClub(['A', null]), null);
  assert.equal(likelyClub(['A', 'A', 'B', 'B']), null);
});

test('gamertags are added once', () => {
  assert.deepEqual(['Mate', ' mate ', '', 'Two'].reduce(addTag, [] as string[]), ['Mate', 'Two']);
  assert.equal(nameKey('  The   Club '), 'the club');
});
