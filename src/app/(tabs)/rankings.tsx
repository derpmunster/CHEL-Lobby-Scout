import { useState } from 'react';
import { Text, View } from 'react-native';
import { stats } from '../../data/source';
import { clubScore, playerScore } from '../../lib/analysis';
import type { Club, Player } from '../../lib/types';
import { useData } from '../../ui/DataProvider';
import { useLookup } from '../../ui/hooks';
import { List, Loading, Notice, P, Screen, Segments } from '../../ui/kit';
import { ClubRow, PlayerRow } from '../../ui/parts';
import { c } from '../../ui/theme';

type Tab = 'clubs' | 'skaters' | 'goalies';
export default function Rankings() {
  const { data } = useData();
  const [tab, setTab] = useState<Tab>('clubs');
  const look = useLookup([...data.seenClubs, '|', ...data.seenPlayers].join(), async () => {
    const [clubs, players] = await Promise.all([Promise.all(data.seenClubs.map(stats.getClub)), Promise.all(data.seenPlayers.map(stats.getPlayer))]);
    const rank = <T,>(items: (T | null)[], score: (x: T) => number | null) => items.flatMap((x) => { const s = x && score(x); return x && s !== null ? [{ x, s: s as number }] : []; }).sort((a, b) => b.s - a.s).map((e) => e.x);
    return { clubs: rank<Club>(clubs, clubScore), players: rank<Player>(players, playerScore) };
  });
  const v = look.value;
  const rows = !v ? [] : tab === 'clubs' ? v.clubs.map((x) => <ClubRow key={x.id} club={x} />)
    : v.players.filter((p) => (tab === 'goalies') === !!p.goalie).map((p) => <PlayerRow key={p.gamertag} player={p} />);
  return (
    <Screen title="Rankings" sample>
      <Segments<Tab> options={[['clubs', 'Clubs'], ['skaters', 'Skaters'], ['goalies', 'Goalies']]} value={tab} onChange={setTab} />
      <P muted>Ranked from the clubs and players you’ve scanned or opened.</P>
      {look.failed && <Notice tone="bad">Rankings could not be loaded.</Notice>}
      {!v && !look.failed && <Loading />}
      {v && !rows.length && <P>{`No ${tab} yet. Scan a lobby or open one from Search.`}</P>}
      {rows.length > 0 && <List>{rows.map((row, i) => (
        <View key={row.key} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ width: 34, textAlign: 'right', color: c.muted, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{i + 1}</Text><View style={{ flex: 1 }}>{row}</View>
        </View>))}</List>}
    </Screen>
  );
}
