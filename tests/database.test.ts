import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testDatabase } from './db';

const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b', C = '00000000-0000-0000-0000-00000000000c';
const T = '2026-12-18 20:00+00';

async function setup() {
  const { db, as } = await testDatabase();
  await db.query('insert into auth.users values ($1), ($2), ($3)', [A, B, C]);
  const add = (uid: string, id: string, club: string, opponent: string, us: number, them: number, at = T, ot = false) =>
    as(uid, 'insert into shared_games (id, club, opponent, goals_for, goals_against, overtime, played_at) values ($1,$2,$3,$4,$5,$6,$7)', [id, club, opponent, us, them, ot, at]);
  const games = async (name: string, uid: string | null = null) => (await as(uid, 'select * from club_games($1)', [name])).rows;
  return { as, add, games };
}

test('people see and change only their own uploads', async () => {
  const { as, add } = await setup();
  await add(A, '1', 'Us', 'Them', 3, 1);
  assert.equal((await as(B, 'select * from shared_games')).rows.length, 0);
  assert.equal((await as(B, 'delete from shared_games')).affectedRows, 0);
  await assert.rejects(as(null, 'select * from shared_games'), /permission denied/);
  await assert.rejects(as(null, `insert into shared_games (id, club, opponent, goals_for, goals_against, overtime, played_at) values ('x','a','b',1,0,false,now())`), /permission denied/);
  await assert.rejects(as(B, `insert into shared_games (uploader, id, club, opponent, goals_for, goals_against, overtime, played_at) values ('${A}','x','a','b',1,0,false,now())`), /row-level security/);
  assert.equal((await as(A, 'delete from shared_games')).affectedRows, 1);
});

test('impossible results are refused', async () => {
  const { add } = await setup();
  await assert.rejects(add(A, '1', 'Us', 'Them', 2, 2));
  await assert.rejects(add(A, '1', 'Us', ' us ', 2, 1));
  await assert.rejects(add(A, '1', 'Us', 'Them', 5, 1, T, true));
  await assert.rejects(add(A, '1', 'Us', 'x'.repeat(41), 2, 1));
  await assert.rejects(add(A, '1', 'Us', '  ', 2, 1));
});

test('one match uploaded by three people counts once, confirmed, from both sides', async () => {
  const { add, games } = await setup();
  await add(A, '1', 'Us', 'Them', 3, 1);
  await add(C, '1', 'US', 'them', 3, 1, '2026-12-18 20:04+00');
  assert.equal((await games('us'))[0].confirmed, false);
  await add(B, '1', 'Them', ' us', 1, 3, '2026-12-18 20:30+00');
  const [us, them] = [await games('Us'), await games('THEM')];
  assert.deepEqual([us.length, us[0].goals_for, us[0].goals_against, us[0].confirmed], [1, 3, 1, true]);
  assert.deepEqual([them.length, them[0].goals_for, them[0].goals_against, them[0].confirmed], [1, 1, 3, true]);
  assert.deepEqual(Object.keys(us[0]), ['opponent', 'goals_for', 'goals_against', 'overtime', 'played_at', 'confirmed']);
});

test('one person cannot confirm their own match', async () => {
  const { add, games } = await setup();
  await add(A, '1', 'Us', 'Them', 3, 1);
  await add(A, '2', 'Them', 'Us', 1, 3);
  assert.deepEqual((await games('Us')).map((g) => g.confirmed), [false]);
});

test('different scores and later rematches stay separate, newest first', async () => {
  const { add, games } = await setup();
  await add(A, '1', 'Us', 'Them', 3, 1);
  await add(A, '2', 'Us', 'Them', 4, 1);
  await add(A, '3', 'Us', 'Them', 3, 1, '2026-12-19 20:00+00');
  const all = await games('Us', B);
  assert.equal(all.length, 3);
  assert.equal(new Date(all[0].played_at as string).getUTCDate(), 19);
  assert.deepEqual(await games('Nobody'), []);
});
