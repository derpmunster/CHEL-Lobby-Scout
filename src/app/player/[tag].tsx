import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';
import { withPlayer } from '../../lib/analysis';
import { playerNote } from '../../lib/store';
import { useData } from '../../ui/DataProvider';
import { count } from '../../ui/format';
import { H, List, NoteEditor, P, Screen } from '../../ui/kit';
import { RecordCard, ResultRow } from '../../ui/parts';
import { c } from '../../ui/theme';

export default function PlayerScreen() {
  const { tag } = useLocalSearchParams<{ tag: string }>();
  const games = withPlayer(useData().data.results, tag);
  return (
    <Screen>
      <Text accessibilityRole="header" style={{ color: c.text, fontSize: 28, fontWeight: '800' }}>{tag}</Text>
      <P muted>Only on this phone. Player names are never shared.</P>
      <NoteEditor storeKey={playerNote(tag)} placeholder="Always cuts to the middle? Write it down." />
      {games.length > 0 ? <><H>When you’ve faced them</H><RecordCard games={games} detail={count(games.length, 'game')} /><List>{games.map((g) => <ResultRow key={g.id} result={g} />)}</List></>
        : <P muted>No saved games against them yet.</P>}
    </Screen>
  );
}
