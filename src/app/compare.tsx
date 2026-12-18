import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { stats } from '../data/source';
import { clubGames, goalDiff, winEstimate, winPct } from '../lib/analysis';
import type { Club, Player } from '../lib/types';
import { pct, signed } from '../ui/format';
import { useLookup } from '../ui/hooks';
import { ChanceBar, Field, List, P, Row, Screen, Segments, VersusTable, type Versus } from '../ui/kit';

type Kind = 'club' | 'player';
export default function Compare() {
  const p = useLocalSearchParams<{ kind?: Kind; a?: string; b?: string }>();
  const [kind, setKind] = useState<Kind>(p.kind ?? 'club');
  const [a, setA] = useState(p.a ?? '');
  const [b, setB] = useState(p.b ?? '');
  return (
    <Screen sample>
      <Segments<Kind> options={[['club', 'Clubs'], ['player', 'Players']]} value={kind} onChange={(k) => { setKind(k); setA(''); setB(''); }} />
      <Picker key={`${kind}a`} label="First" kind={kind} value={a} onChange={setA} />
      <Picker key={`${kind}b`} label="Second" kind={kind} value={b} onChange={setB} />
      {a && b ? (kind === 'club' ? <Clubs a={a} b={b} /> : <Players a={a} b={b} />) : <P muted>{`Choose two ${kind === 'club' ? 'clubs' : 'players'} to compare.`}</P>}
    </Screen>
  );
}

function Picker({ label, kind, value, onChange }: { label: string; kind: Kind; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState('');
  const name = useLookup(`${kind}:${value}`, async () => (!value ? '' : kind === 'club' ? (await stats.getClub(value))?.name ?? '' : value));
  const found = useLookup(`${kind}?${text}`, async () => (text.trim().length < 2 ? []
    : kind === 'club' ? (await stats.searchClubs(text)).map((x) => ({ id: x.id, name: x.name })) : (await stats.searchPlayers(text)).map((x) => ({ id: x.gamertag, name: x.gamertag }))));
  if (value) return <List><Row title={name.value ?? '…'} detail={`${label} · tap to change`} onPress={() => { onChange(''); setText(''); }} /></List>;
  return <><Field label={`${label} ${kind}`} value={text} onChangeText={setText} placeholder="Type a name" autoCorrect={false} autoCapitalize="none" />
    {!!found.value?.length && <List>{found.value.slice(0, 5).map((x) => <Row key={x.id} title={x.name} onPress={() => onChange(x.id)} />)}</List>}</>;
}

const one = (n: number) => n.toFixed(1);
function Clubs({ a, b }: { a: string; b: string }) {
  const { value } = useLookup<(Club | null)[]>(`${a}|${b}`, () => Promise.all([stats.getClub(a), stats.getClub(b)]));
  const [x, y] = value ?? [];
  if (!x || !y) return null;
  const row = (label: string, f: (c: Club) => number, show: Versus['show'], lowerIsBetter = false): Versus => ({ label, a: f(x), b: f(y), show, lowerIsBetter });
  return <>
    <ChanceBar chance={winEstimate(x, y)} a={x.name} b={y.name} caption="Rough estimate from season record and goal difference." />
    <VersusTable a={x.name} b={y.name} rows={[
      row('Win rate', winPct, pct), row('Games', clubGames, String), row('Goals for', (c) => c.goalsFor / clubGames(c), one),
      row('Goals against', (c) => c.goalsAgainst / clubGames(c), one, true), row('Goal difference', goalDiff, signed), row('Division', (c) => c.division, String, true)]} />
  </>;
}
function Players({ a, b }: { a: string; b: string }) {
  const { value } = useLookup<(Player | null)[]>(`${a}|${b}`, () => Promise.all([stats.getPlayer(a), stats.getPlayer(b)]));
  const [x, y] = value ?? [];
  if (!x || !y) return null;
  if (x.goalie && y.goalie) return <VersusTable a={x.gamertag} b={y.gamertag} rows={[
    { label: 'Save rate', a: x.goalie.savePct, b: y.goalie.savePct, show: (n) => `${(n * 100).toFixed(1)}%` },
    { label: 'Goals against', a: x.goalie.gaa, b: y.goalie.gaa, show: (n) => n.toFixed(2), lowerIsBetter: true },
    { label: 'Shutouts', a: x.goalie.shutouts, b: y.goalie.shutouts, show: String }, { label: 'Games', a: x.goalie.games, b: y.goalie.games, show: String }]} />;
  const s = x.skater; const t = y.skater;
  if (!s || !t) return <P muted>A goalie and a skater have no stats in common. Choose two of the same kind.</P>;
  type K = 'goals' | 'assists' | 'plusMinus' | 'shots' | 'hits' | 'takeaways' | 'giveaways';
  const per = (label: string, k: K, lowerIsBetter = false, show: Versus['show'] = one): Versus => ({ label, a: s[k] / Math.max(1, s.games), b: t[k] / Math.max(1, t.games), show, lowerIsBetter });
  return <><VersusTable a={x.gamertag} b={y.gamertag} rows={[per('Goals', 'goals'), per('Assists', 'assists'), per('Plus/minus', 'plusMinus', false, signed), per('Shots', 'shots'), per('Hits', 'hits'),
    per('Takeaways', 'takeaways'), per('Giveaways', 'giveaways', true), { label: 'Passing', a: s.passPct, b: t.passPct, show: pct }, { label: 'Games', a: s.games, b: t.games, show: String }]} />
    <P muted>Per game, except passing and games.</P></>;
}
