import { useRouter } from 'expo-router';
import { recordText, tally } from '../../lib/analysis';
import { useData } from '../../ui/DataProvider';
import { signed } from '../../ui/format';
import { Button, Figures, H, List, P, Screen } from '../../ui/kit';
import { ResultRow } from '../../ui/parts';

export default function Matches() {
  const router = useRouter();
  const games = [...useData().data.results].sort((a, b) => b.playedAt - a.playedAt);
  const t = tally(games);
  const last = tally(games.slice(0, 10));
  return (
    <Screen title="Your matches">
      <Button label="Save a match" icon="add" onPress={() => router.push('/result')} />
      {!games.length && <P muted>Save the score after each game. Next time you meet that club, you’ll see how you did.</P>}
      {games.length > 0 && <>
        <Figures items={[['Record', recordText(t)], ['Last ten', recordText(last)], ['Goal diff.', signed((t.goalsFor - t.goalsAgainst) / games.length)]]} />
        <H>All matches</H><List>{games.map((g) => <ResultRow key={g.id} result={g} />)}</List></>}
    </Screen>
  );
}
