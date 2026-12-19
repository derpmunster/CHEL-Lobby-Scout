import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { playerTotals, tally } from '../../lib/analysis';
import { useData } from '../../ui/DataProvider';
import { count, signed } from '../../ui/format';
import { Button, Figures, H, List, P, Screen } from '../../ui/kit';
import { PlayerTable, RecordCard, ResultRow } from '../../ui/parts';
import { Puck } from '../../ui/rink';

export default function Matches() {
  const router = useRouter();
  const games = [...useData().data.results].sort((a, b) => b.playedAt - a.playedAt);
  const t = tally(games);
  const players = playerTotals(games, 'us');
  return (
    <Screen title="Your matches">
      {games.length > 0 && <RecordCard games={games} detail={count(games.length, 'game')} />}
      <Button label="Save a match" icon="add" onPress={() => router.push('/result')} />
      {!games.length && <P muted>Take a photo of the score screen after each game. It saves the score and what every player did.</P>}
      {games.length > 0 && <>
        <H>Last five, newest first</H>
        <View style={{ flexDirection: 'row', gap: 10 }}>{games.slice(0, 5).map((g) => <Puck key={g.id} {...g} />)}</View>
        <Figures items={[['Goals a game', (t.goalsFor / games.length).toFixed(1)], ['Let in', (t.goalsAgainst / games.length).toFixed(1)], ['Goal diff.', signed((t.goalsFor - t.goalsAgainst) / games.length)]]} />
        {players.length > 0 && <PlayerTable title="Your players" players={players} />}
        <H>All matches</H><List>{games.map((g) => <ResultRow key={g.id} result={g} />)}</List></>}
    </Screen>
  );
}
