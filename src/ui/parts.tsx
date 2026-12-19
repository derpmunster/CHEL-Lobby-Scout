import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { lineOf, recordText, tally, type MetClub, type PlayerTotals } from '../lib/analysis';
import type { SavedResult } from '../lib/types';
import { count, day } from './format';
import { useData } from './DataProvider';
import { H, List, Row } from './kit';
import { display } from './palette';
import { Crest, Puck, RecordBoard } from './rink';
import { useTheme } from './theme';

export function Score({ us, them }: { us: number; them: number }) {
  return <Text style={{ color: useTheme().text, fontFamily: display, fontSize: 24 }}>{us}–{them}</Text>;
}

/** A saved match. Tapping it opens the form to edit or delete it. */
export function ResultRow({ result, showOpponent = true }: { result: SavedResult; showOpponent?: boolean }) {
  const router = useRouter();
  const mine = lineOf(result, useData().data.me);
  const did = !mine || mine.side !== 'us' ? '' : mine.saves !== null ? `You: ${count(mine.saves, 'save')}` : `You: ${mine.goals} G, ${mine.assists} A`;
  return <Row title={showOpponent ? result.opponentName : day(result.playedAt)} detail={[showOpponent ? day(result.playedAt) : '', did, result.note].filter(Boolean).join(' · ')}
    left={<Puck {...result} />} right={<Score {...result} />} onPress={() => router.push({ pathname: '/result', params: { edit: result.id } })} />;
}
export function ClubRow({ club }: { club: MetClub }) {
  const router = useRouter();
  const { text } = useTheme();
  return <Row title={club.name} detail={`${count(club.games.length, 'game')} · ${day(club.games[0].playedAt)}`}
    left={<Crest name={club.name} />} right={<Text style={{ color: text, fontFamily: display, fontSize: 21 }}>{recordText(tally(club.games))}</Text>}
    onPress={() => router.push({ pathname: '/club/[name]', params: { name: club.name } })} />;
}
export function RecordCard({ games, detail }: { games: { us: number; them: number; overtime: boolean }[]; detail: string }) {
  const t = tally(games);
  return <RecordBoard {...t} detail={`Goals ${t.goalsFor}–${t.goalsAgainst} in ${detail}`} />;
}

export const savePct = (p: PlayerTotals) => (p.shots ? `${((p.saves / p.shots) * 100).toFixed(1)}%` : '–');
/** Games, goals, assists and points per player, with saves for goalies. */
export function PlayerTable({ title, players, onPress }: { title: string; players: PlayerTotals[]; onPress?: (tag: string) => void }) {
  const c = useTheme();
  const cells = (values: (string | number)[], head = false) => values.map((v, i) => <Text key={i} style={{ width: 34, textAlign: 'center', color: head ? c.muted : c.text, fontFamily: display, fontSize: head ? 17 : 22 }}>{v}</Text>);
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingRight: 14 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={{ flex: 1 }}><H>{title}</H></View>{cells(['G', 'A', 'P'], true)}
      </View>
      <List>
        {players.map((p) => <Row key={p.tag} title={p.tag} onPress={onPress && (() => onPress(p.tag))}
          detail={[count(p.games, 'game'), p.inGoal ? `${count(p.saves, 'save')}, ${savePct(p)}` : ''].filter(Boolean).join(' · ')}
          right={<View style={{ flexDirection: 'row' }} accessible accessibilityLabel={`${p.goals} goals, ${p.assists} assists`}>
            {cells([p.goals, p.assists, p.goals + p.assists])}
          </View>} />)}
      </List>
    </>
  );
}
