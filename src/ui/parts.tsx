import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { clubGrade, headToHead, playerGrade, recordText, clubGames, winPct } from '../lib/analysis';
import type { Club, Match, Player, SavedResult } from '../lib/types';
import { useData } from './DataProvider';
import { clubRef, day, pct } from './format';
import { Button, Card, GradeMark, H, List, P, Row } from './kit';
import { c } from './theme';

export const playerSummary = (p: Player) => p.goalie
  ? `G · ${(p.goalie.savePct * 100).toFixed(1)}% saves · ${p.goalie.gaa.toFixed(2)} GAA · ${p.goalie.games} GP`
  : p.skater && p.skater.games
    ? `${p.position} · ${((p.skater.goals + p.skater.assists) / p.skater.games).toFixed(1)} points a game · ${p.skater.games} GP`
    : `${p.position} · no games yet`;

export function PlayerRow({ player, tag }: { player: Player; tag?: string }) {
  const router = useRouter();
  return <Row title={player.gamertag} detail={[tag, playerSummary(player)].filter(Boolean).join(' · ')} left={<GradeMark grade={playerGrade(player)} />}
    onPress={() => router.push({ pathname: '/player/[tag]', params: { tag: player.gamertag } })} />;
}
export function ClubRow({ club }: { club: Club }) {
  const router = useRouter();
  return <Row title={club.name} detail={`Division ${club.division} · ${club.wins}–${club.losses}–${club.otLosses} · ${pct(winPct(club))} wins · ${clubGames(club)} GP`}
    left={<GradeMark grade={clubGrade(club)} />} onPress={() => router.push({ pathname: '/club/[id]', params: { id: club.id } })} />;
}

export const outcome = (us: number, them: number, overtime: boolean) => (us > them ? (overtime ? 'OTW' : 'W') : overtime ? 'OTL' : 'L');
export function Outcome({ us, them, overtime }: { us: number; them: number; overtime: boolean }) {
  const won = us > them;
  return <Text style={{ width: 40, fontWeight: '800', fontSize: 15, color: won ? c.win : c.red }}>{outcome(us, them, overtime)}</Text>;
}
const Score = ({ us, them }: { us: number; them: number }) => <Text style={{ color: c.text, fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{us}–{them}</Text>;

export function ResultRow({ result, showOpponent = true }: { result: SavedResult; showOpponent?: boolean }) {
  const router = useRouter();
  return <Row title={showOpponent ? result.opponentName : day(result.playedAt)}
    detail={[showOpponent ? day(result.playedAt) : '', result.note].filter(Boolean).join(' · ')}
    left={<Outcome {...result} />} right={<Score {...result} />}
    onPress={() => router.push({ pathname: '/result', params: { edit: result.id } })} />;
}
export function MatchRow({ match, clubId }: { match: Match; clubId: string }) {
  const router = useRouter();
  return <Row title={match.them.name} detail={day(match.endedAt)} left={<Outcome us={match.us.goals} them={match.them.goals} overtime={match.overtime} />}
    right={<Score us={match.us.goals} them={match.them.goals} />}
    onPress={() => router.push({ pathname: '/match/[club]/[id]', params: { club: clubId, id: match.id } })} />;
}

export function HeadToHeadSection({ club }: { club: { id: string | null; name: string } }) {
  const router = useRouter();
  const { data } = useData();
  const h = headToHead(data.results, club);
  const add = () => router.push({ pathname: '/result', params: { opponent: clubRef(club), name: club.name } });
  return (
    <>
      <H>You against them</H>
      {h.games.length ? (
        <>
          <Card>
            <Text style={{ color: c.text, fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{recordText(h)}</Text>
            <P muted>Wins, losses, overtime losses</P>
            <P muted>{`Goals ${h.goalsFor}–${h.goalsAgainst} in ${h.games.length} saved ${h.games.length === 1 ? 'game' : 'games'}`}</P>
          </Card>
          <List>{h.games.slice(0, 5).map((r) => <ResultRow key={r.id} result={r} showOpponent={false} />)}</List>
        </>
      ) : <P muted>No saved games against them. Save the result after you play, and it shows up here next time.</P>}
      <Button label="Save a result" icon="add" onPress={add} />
    </>
  );
}
