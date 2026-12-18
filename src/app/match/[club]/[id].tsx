import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { stats } from '../../../data/source';
import { deservedWin } from '../../../lib/analysis';
import type { MatchSide } from '../../../lib/types';
import { clock, day, pct } from '../../../ui/format';
import { useLookup } from '../../../ui/hooks';
import { ChanceBar, H, List, Loading, P, Row, Screen, VersusTable } from '../../../ui/kit';
import { c } from '../../../ui/theme';

const whole = (n: number) => String(Math.round(n));
export default function MatchScreen() {
  const { club, id } = useLocalSearchParams<{ club: string; id: string }>();
  const look = useLookup(`${club}/${id}`, async () => (await stats.getClub(club))?.recentMatches.find((m) => m.id === id) ?? null);
  if (look.value === undefined && !look.failed) return <Screen><Loading /></Screen>;
  const m = look.value;
  if (!m) return <Screen><P>This match is no longer in the club’s last five.</P></Screen>;
  return (
    <Screen sample>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Text style={{ color: c.text, fontSize: 48, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{m.us.goals}–{m.them.goals}</Text>
        <P muted>{day(m.endedAt)}{m.overtime ? ' · overtime' : ''}</P>
      </View>
      <VersusTable a={m.us.name} b={m.them.name} rows={[
        { label: 'Shots', a: m.us.shots, b: m.them.shots, show: whole },
        { label: 'Hits', a: m.us.hits, b: m.them.hits, show: whole },
        { label: 'Time on attack', a: m.us.attackSeconds, b: m.them.attackSeconds, show: clock },
        { label: 'Passing', a: m.us.passPct, b: m.them.passPct, show: pct },
        { label: 'Power-play goals', a: m.us.ppGoals, b: m.them.ppGoals, show: whole },
        { label: 'Power plays', a: m.us.ppChances, b: m.them.ppChances, show: whole },
      ]} />
      <ChanceBar chance={deservedWin(m)} a={m.us.name} b={m.them.name} caption="How often a game played like this is won, judging by shots, attack time, passing and power plays." />
      <Box side={m.us} /><Box side={m.them} />
    </Screen>
  );
}
const Box = ({ side }: { side: MatchSide }) => (
  <><H>{side.name}</H><List>{side.players.map((l) => <Row key={l.gamertag} title={l.gamertag}
    detail={l.position === 'G' ? `G · ${l.saves} saves on ${l.shotsAgainst} shots` : `${l.position} · ${l.shots} shots · ${l.hits} hits`}
    right={l.position === 'G' ? undefined : <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{l.goals} G  {l.assists} A</Text>} />)}</List></>
);
