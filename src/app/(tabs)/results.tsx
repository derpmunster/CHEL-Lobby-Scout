import { useRouter } from 'expo-router';
import { tally, recordText } from '../../lib/analysis';
import type { SavedResult } from '../../lib/types';
import { useData } from '../../ui/DataProvider';
import { signed } from '../../ui/format';
import { Button, Figures, H, List, P, Row, Screen } from '../../ui/kit';
import { ResultRow } from '../../ui/parts';

export default function Results() {
  const router = useRouter();
  const { data } = useData();
  const games = [...data.results].sort((a, b) => b.playedAt - a.playedAt);
  const t = tally(games);
  const groups = new Map<string, SavedResult[]>();
  for (const g of games) { const k = g.clubId ?? `name:${g.opponentName.trim().toLowerCase()}`; groups.set(k, [...(groups.get(k) ?? []), g]); }
  const rivals = [...groups].filter(([, g]) => g.length > 1).sort((a, b) => b[1].length - a[1].length).slice(0, 5);
  return (
    <Screen title="Your results">
      <Button label="Save a result" icon="add" onPress={() => router.push('/result')} />
      {!games.length && <P muted>Save a score after each game. Next time you meet that club, you’ll see how you did.</P>}
      {games.length > 0 && <Figures items={[['Record', recordText(t)], ['Games', String(games.length)], ['Goal diff.', signed((t.goalsFor - t.goalsAgainst) / games.length)]]} />}
      {rivals.length > 0 && <><H>Clubs you keep meeting</H><List>{rivals.map(([k, g]) => <Row key={k} title={g[0].opponentName} detail={`${recordText(tally(g))} in ${g.length} games`}
        onPress={() => router.push({ pathname: '/club/[id]', params: { id: g[0].clubId ?? `name:${g[0].opponentName}` } })} />)}</List></>}
      {games.length > 0 && <><H>All games</H><List>{games.map((g) => <ResultRow key={g.id} result={g} />)}</List></>}
    </Screen>
  );
}
