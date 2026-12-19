import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { nameKey, playerTotals, withPlayer } from '../../lib/analysis';
import { playerNote } from '../../lib/store';
import { useData } from '../../ui/DataProvider';
import { count } from '../../ui/format';
import { Figures, H, List, NoteEditor, P, Screen } from '../../ui/kit';
import { RecordCard, ResultRow, savePct } from '../../ui/parts';
import { display, white } from '../../ui/palette';

export default function PlayerScreen() {
  const { tag } = useLocalSearchParams<{ tag: string }>();
  const { results } = useData().data;
  const games = withPlayer(results, tag);
  const t = playerTotals(results, 'them').find((p) => nameKey(p.tag) === nameKey(tag));
  return (
    <Screen hero={<Text accessibilityRole="header" style={{ color: white, fontFamily: display, fontSize: 34, lineHeight: 40 }}>{tag}</Text>}>
      <P muted>Only on this phone. Player names are never shared.</P>
      <NoteEditor storeKey={playerNote(tag)} placeholder="Always cuts to the middle? Write it down." />
      {t && <><H>Against you</H><Figures items={t.inGoal === t.games ? [['Games', `${t.games}`], ['Saves', `${t.saves}`], ['Save %', savePct(t)]] : [['Games', `${t.games}`], ['Goals', `${t.goals}`], ['Assists', `${t.assists}`]]} /></>}
      {games.length > 0 ? <><H>When you’ve faced them</H><RecordCard games={games} detail={count(games.length, 'game')} /><List>{games.map((g) => <ResultRow key={g.id} result={g} />)}</List></>
        : <P muted>No saved games against them yet.</P>}
    </Screen>
  );
}
