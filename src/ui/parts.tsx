import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { recordText, tally, type MetClub } from '../lib/analysis';
import type { SavedResult } from '../lib/types';
import { count, day } from './format';
import { Card, P, Row } from './kit';
import { c } from './theme';

export const Outcome = ({ us, them, overtime }: { us: number; them: number; overtime: boolean }) => (
  <Text style={{ width: 40, fontWeight: '800', fontSize: 15, color: us > them ? c.win : c.red }}>{us > them ? (overtime ? 'OTW' : 'W') : overtime ? 'OTL' : 'L'}</Text>
);
export const Score = ({ us, them }: { us: number; them: number }) => <Text style={{ color: c.text, fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{us}–{them}</Text>;

/** A saved match. Tapping it opens the form to edit or delete it. */
export function ResultRow({ result, showOpponent = true }: { result: SavedResult; showOpponent?: boolean }) {
  const router = useRouter();
  return <Row title={showOpponent ? result.opponentName : day(result.playedAt)} detail={[showOpponent ? day(result.playedAt) : '', result.note].filter(Boolean).join(' · ')}
    left={<Outcome {...result} />} right={<Score {...result} />} onPress={() => router.push({ pathname: '/result', params: { edit: result.id } })} />;
}
export function ClubRow({ club }: { club: MetClub }) {
  const router = useRouter();
  return <Row title={club.name} detail={`Last met ${day(club.games[0].playedAt).toLowerCase()} · ${count(club.games.length, 'game')}`}
    right={<Text style={{ color: c.text, fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{recordText(tally(club.games))}</Text>}
    onPress={() => router.push({ pathname: '/club/[name]', params: { name: club.name } })} />;
}
export function RecordCard({ games, detail }: { games: { us: number; them: number; overtime: boolean }[]; detail: string }) {
  const t = tally(games);
  return (
    <Card>
      <Text style={{ color: c.text, fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{recordText(t)}</Text>
      <P muted>Wins, losses, overtime losses</P>
      <P muted>{`Goals ${t.goalsFor}–${t.goalsAgainst} in ${detail}`}</P>
    </Card>
  );
}
