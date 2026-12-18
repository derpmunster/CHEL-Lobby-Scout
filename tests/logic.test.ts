import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleSource as s } from '../src/data/sample';
import { clubGames, deservedWin, gamePlan, headToHead, playerGrade, recordText, winEstimate } from '../src/lib/analysis';
import { closest, likelyClub, readLobby } from '../src/lib/lobby';
import { emptyData, mergeData, parseData } from '../src/lib/store';
import type { SavedResult } from '../src/lib/types';

const res = (o: Partial<SavedResult>): SavedResult => ({ id: 'a', clubId: 's1', opponentName: 'X', playedAt: 1, us: 1, them: 0, overtime: false, note: '', ...o });

test('sample matches add up', async () => {
  for (const c of await s.searchClubs('')) {
    assert.equal(c.recentMatches.length, 5);
    for (const m of c.recentMatches) for (const side of [m.us, m.them]) {
      assert.notEqual(m.us.clubId, m.them.clubId);
      assert.notEqual(m.us.goals, m.them.goals);
      const sum = (k: 'goals' | 'shots' | 'hits') => side.players.reduce((n, p) => n + p[k], 0);
      assert.deepEqual([sum('goals'), sum('shots'), sum('hits')], [side.goals, side.shots, side.hits]);
      const p = deservedWin(m);
      assert.ok(p > 0 && p < 1);
    }
  }
  const tags = (await s.searchPlayers('')).map((p) => p.gamertag);
  assert.equal(new Set(tags).size, 56 + 2);
});

test('win estimate is symmetric and favours the better club', async () => {
  const [best, worst] = [(await s.getClub('s4'))!, (await s.getClub('s10'))!];
  assert.ok(winEstimate(best, worst) > 0.8);
  assert.ok(Math.abs(winEstimate(best, worst) + winEstimate(worst, best) - 1) < 1e-9);
  assert.equal(winEstimate(best, best), 0.5);
});

test('grades spread out and need enough games', async () => {
  const all = await s.searchPlayers('');
  assert.ok(new Set(all.map(playerGrade)).size >= 4);
  const p = all.find((x) => x.skater)!;
  assert.equal(playerGrade({ ...p, skater: { ...p.skater!, games: 3 } }), '–');
});

test('head-to-head counts overtime losses and matches by id, then name', () => {
  const rs = [res({ id: '1' }), res({ id: '2', us: 1, them: 2, overtime: true, playedAt: 9 }), res({ id: '3', us: 0, them: 4 }),
    res({ id: '4', clubId: 's2' }), res({ id: '5', clubId: null, opponentName: ' x ' })];
  const h = headToHead(rs, { id: 's1', name: 'X' });
  assert.equal(recordText(h), '2–1–1');
  assert.equal(h.games[0].id, '2');
});

test('lobby text survives misread characters, UI words and teammates', () => {
  const read = readLobby(['HOME', 'READY', 'LW SnipeLahtiBB', 'xT0eDragon', 'Kiekko_KaIle\nMyMate99', 'Pu1kka Mafia', 'NewGuy_11', 'My Club'],
    ['SnipeLahti88', 'xToeDragon', 'Kiekko_Kalle'], ['Pulkka Mafia', 'My Club'], ['MyMate99'], 'My Club');
  assert.deepEqual(read.tags, ['SnipeLahti88', 'xToeDragon', 'Kiekko_Kalle']);
  assert.deepEqual(read.unsure, ['NewGuy_11']);
  assert.equal(read.clubName, 'Pulkka Mafia');
});

test('ambiguous names are not guessed', () => {
  assert.equal(closest('GoalGus', ['GoalGuy', 'GoalGum']), null);
  assert.equal(closest('zzzzzz', ['GoalGuy']), null);
});

test('club is decided by two or more players, never ours or a tie', () => {
  assert.equal(likelyClub(['s1', 's1', 's2', null], null), 's1');
  assert.equal(likelyClub(['s1', null], null), null);
  assert.equal(likelyClub(['s1', 's1', 's2', 's2'], null), null);
  assert.equal(likelyClub(['s1', 's1', 's2', 's2', 's2'], 's2'), 's1');
});

test('game plan handles an unknown lineup', async () => {
  assert.deepEqual(gamePlan(null, []), []);
  const c = (await s.getClub('s4'))!;
  const l = await Promise.all(c.memberTags.map(async (t) => (await s.getPlayer(t))!));
  assert.ok(gamePlan(c, l).length >= 3);
  assert.ok(clubGames(c) > 0);
});

test('backups round-trip, merge without duplicates and reject junk', () => {
  const a = { ...emptyData(), results: [res({ id: '1' })], notes: { 'club:s1': 'mine' } };
  const b = { ...emptyData(), results: [res({ id: '1', us: 7 }), res({ id: '2' })], notes: { 'club:s1': 'theirs' } };
  assert.deepEqual(parseData(JSON.stringify(a)), a);
  const m = mergeData(a, b);
  assert.deepEqual(m.results.map((r) => [r.id, r.us]), [['1', 1], ['2', 1]]);
  assert.equal(m.notes['club:s1'], 'mine\ntheirs');
  assert.equal(mergeData(m, b).notes['club:s1'], 'mine\ntheirs');
  assert.throws(() => parseData('{"hello":1}'));
  assert.equal(parseData(JSON.stringify({ ...a, results: [{ id: 'x', opponentName: 'y', us: 2, them: 2, playedAt: 1 }] })).results.length, 0);
});

test('setup shows for new users only, and importing a backup does not skip it', () => {
  const old = (o: object) => parseData(JSON.stringify({ version: 1, results: [], ...o })).onboarded;
  assert.equal(emptyData().onboarded, false);
  assert.equal(old({}), false);
  assert.equal(old({ myClub: { id: null, name: 'Mine' } }), true);
  assert.equal(old({ results: [res({})] }), true);
  assert.equal(old({ onboarded: true }), true);
  assert.equal(mergeData(emptyData(), { ...emptyData(), onboarded: true }).onboarded, false);
});
