import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { stats } from '../../data/source';
import { playerGrade } from '../../lib/analysis';
import { useData } from '../../ui/DataProvider';
import { pct, signed } from '../../ui/format';
import { useLookup } from '../../ui/hooks';
import { Button, Card, Figures, GradeMark, H, Loading, NoteEditor, Notice, P, Screen } from '../../ui/kit';
import { c } from '../../ui/theme';

export default function PlayerScreen() {
  const router = useRouter();
  const { tag } = useLocalSearchParams<{ tag: string }>();
  const { update } = useData();
  const look = useLookup(tag, async () => {
    const player = await stats.getPlayer(tag);
    return { player, club: player?.clubId ? await stats.getClub(player.clubId) : null };
  });
  const found = look.value?.player?.gamertag;
  useEffect(() => {
    if (found) update((d) => (d.seenPlayers.includes(found) ? d : { ...d, seenPlayers: [...d.seenPlayers, found] }));
  }, [found, update]);

  if (look.failed) return <Screen><Notice tone="bad">This player could not be loaded. Go back and try again.</Notice></Screen>;
  if (!look.value) return <Screen><Loading /></Screen>;
  const { player: p, club } = look.value;
  const s = p?.skater;
  const per = (n: number) => (s && s.games ? (n / s.games).toFixed(1) : '–');
  const positions = Object.entries(p?.gamesByPosition ?? {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const total = positions.reduce((n, [, g]) => n + g, 0);
  return (
    <Screen sample={!!p}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {p && <GradeMark grade={playerGrade(p)} large />}
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={{ color: c.text, fontSize: 26, fontWeight: '800' }}>{p?.gamertag ?? tag}</Text>
          <P muted>{p ? `${p.position} · ${club?.name ?? 'No club'}` : 'No stats for this name'}</P>
        </View>
      </View>
      {s && <><H>Per game</H><Figures items={[['Goals', per(s.goals)], ['Assists', per(s.assists)], ['Plus/minus', s.games ? signed(s.plusMinus / s.games) : '–'],
        ['Shots', per(s.shots)], ['Hits', per(s.hits)], ['Passing', pct(s.passPct)], ['Takeaways', per(s.takeaways)], ['Giveaways', per(s.giveaways)], ['Shooting', s.shots ? pct(s.goals / s.shots) : '–']]} />
        <H>Season</H><Figures items={[['Games', String(s.games)], ['Goals', String(s.goals)], ['Assists', String(s.assists)]]} /></>}
      {p?.goalie && <><H>In net</H><Figures items={[['Save rate', `${(p.goalie.savePct * 100).toFixed(1)}%`], ['Goals against', p.goalie.gaa.toFixed(2)], ['Shutouts', String(p.goalie.shutouts)], ['Games', String(p.goalie.games)]]} /></>}
      {positions.length > 0 && <><H>Positions</H><Card>{positions.map(([pos, n]) => (
        <View key={pos} accessible accessibilityLabel={`${pos}: ${n} games`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={{ color: c.text, width: 32, fontWeight: '700', fontSize: 16 }}>{pos}</Text>
          <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: c.line }}><View style={{ width: `${(n / total) * 100}%`, height: 10, borderRadius: 5, backgroundColor: c.ice }} /></View>
          <Text style={{ color: c.muted, width: 64, textAlign: 'right', fontSize: 14 }}>{n} GP</Text>
        </View>))}</Card></>}
      {p && <Button label="Compare" icon="git-compare-outline" kind="plain" onPress={() => router.push({ pathname: '/compare', params: { kind: 'player', a: p.gamertag, b: '' } })} />}
      {club && <Button label={`Open ${club.name}`} kind="plain" onPress={() => router.push({ pathname: '/club/[id]', params: { id: club.id } })} />}
      <NoteEditor storeKey={`player:${tag.toLowerCase()}`} placeholder="Always cuts to the middle? Write it down." />
    </Screen>
  );
}
