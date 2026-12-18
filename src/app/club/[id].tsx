import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { stats } from '../../data/source';
import { clubGames, clubGrade, goalDiff, winPct } from '../../lib/analysis';
import type { Player } from '../../lib/types';
import { useData } from '../../ui/DataProvider';
import { noteKey, pct, signed } from '../../ui/format';
import { useLookup } from '../../ui/hooks';
import { Button, Figures, GradeMark, H, List, Loading, NoteEditor, Notice, P, Screen } from '../../ui/kit';
import { HeadToHeadSection, MatchRow, PlayerRow } from '../../ui/parts';
import { c } from '../../ui/theme';

export default function ClubScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, update } = useData();
  const typed = id.startsWith('name:') ? { id: null, name: id.slice(5) } : null;
  const look = useLookup(id, async () => {
    const club = typed ? null : await stats.getClub(id);
    const members = club ? await Promise.all(club.memberTags.map((t) => stats.getPlayer(t))) : [];
    return { club, members: members.filter((p): p is Player => !!p) };
  });
  const found = look.value?.club?.id;
  useEffect(() => {
    if (found) update((d) => (d.seenClubs.includes(found) ? d : { ...d, seenClubs: [...d.seenClubs, found] }));
  }, [found, update]);

  if (look.failed) return <Screen><Notice tone="bad">This club could not be loaded. Go back and try again.</Notice></Screen>;
  if (!look.value) return <Screen><Loading /></Screen>;
  const { club, members } = look.value;
  const who = club ?? typed;
  if (!who) return <Screen><P>Club not found.</P></Screen>;
  const isMine = club?.id === data.myClub.id;
  return (
    <Screen sample={!!club}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {club && <GradeMark grade={clubGrade(club)} large />}
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={{ color: c.text, fontSize: 26, fontWeight: '800' }}>{who.name}</Text>
          <P muted>{club ? `Division ${club.division}${isMine ? ' · your club' : ''}` : 'No stats for this club'}</P>
        </View>
      </View>
      {club && <Figures items={[['Record', `${club.wins}–${club.losses}–${club.otLosses}`], ['Win rate', pct(winPct(club))], ['Games', String(clubGames(club))],
        ['Goals for', (club.goalsFor / clubGames(club)).toFixed(1)], ['Against', (club.goalsAgainst / clubGames(club)).toFixed(1)], ['Goal diff.', signed(goalDiff(club))]]} />}
      {club && !isMine && <Button label="Compare" icon="git-compare-outline" kind="plain" onPress={() => router.push({ pathname: '/compare', params: { kind: 'club', a: data.myClub.id ?? '', b: club.id } })} />}
      {!isMine && <HeadToHeadSection club={who} />}
      {club && <><H>Last five matches</H><List>{club.recentMatches.map((m) => <MatchRow key={m.id} match={m} clubId={club.id} />)}</List>
        <H>Roster</H><List>{members.map((p) => <PlayerRow key={p.gamertag} player={p} />)}</List></>}
      {!isMine && <NoteEditor storeKey={noteKey(who)} placeholder="What works against them?" />}
    </Screen>
  );
}
