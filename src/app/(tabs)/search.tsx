import { useRouter } from 'expo-router';
import { useState } from 'react';
import { stats } from '../../data/source';
import { useLookup } from '../../ui/hooks';
import { Button, Field, H, List, Loading, Notice, P, Screen } from '../../ui/kit';
import { ClubRow, PlayerRow } from '../../ui/parts';

export default function Search() {
  const router = useRouter();
  const [text, setText] = useState('');
  const q = text.trim();
  const look = useLookup(q.toLowerCase(), async () => (q.length < 2 ? null : { clubs: await stats.searchClubs(q), players: await stats.searchPlayers(q) }));
  const r = look.value;
  return (
    <Screen title="Search" sample>
      <Field label="Club or gamertag" value={text} onChangeText={setText} placeholder={stats.isSample ? 'Try “pulkka” or “gus”' : 'Type a name'} autoCapitalize="none" autoCorrect={false} clearButtonMode="while-editing" />
      {look.failed && <Notice tone="bad">Search failed. Check your connection and try again.</Notice>}
      {q.length >= 2 && r === undefined && !look.failed && <Loading />}
      {r && !r.clubs.length && !r.players.length && <P muted>{`Nothing matches “${q}”. Check the spelling.`}</P>}
      {!!r?.clubs.length && <><H>Clubs</H><List>{r.clubs.slice(0, 20).map((x) => <ClubRow key={x.id} club={x} />)}</List></>}
      {!!r?.players.length && <><H>Players</H><List>{r.players.slice(0, 20).map((p) => <PlayerRow key={p.gamertag} player={p} />)}</List></>}
      {q.length < 2 && <Button label="Compare two clubs or players" icon="git-compare-outline" kind="plain" onPress={() => router.push('/compare')} />}
    </Screen>
  );
}
