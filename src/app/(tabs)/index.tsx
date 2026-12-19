import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { clubsMet, lastClubOf, nameKey, playersMet } from '../../lib/analysis';
import { likelyClub, readLobby } from '../../lib/lobby';
import { addTag, playingNow } from '../../lib/store';
import { Chips } from '../../ui/Chips';
import { useData } from '../../ui/DataProvider';
import { Button, Field, H, List, Notice, P, Row, Screen } from '../../ui/kit';
import { ClubRow } from '../../ui/parts';
import { PhotoPicker, usePhoto } from '../../ui/Photo';
import { TeamCard } from '../../ui/TeamCard';
import { board, display } from '../../ui/palette';
import { Board, BoardText, Crest } from '../../ui/rink';
import { useTheme } from '../../ui/theme';

export default function Scout() {
  const router = useRouter();
  const { data, update } = useData();
  const now = playingNow(data);
  const c = useTheme();
  const [tags, setTags] = useState<string[]>([]);
  const [unsure, setUnsure] = useState<string[]>([]);
  const [club, setClub] = useState('');
  const [typed, setTyped] = useState('');

  const met = clubsMet(data.results);
  const knownTags = playersMet(data.results);
  const guess = club.trim() ? null : likelyClub(tags.map((t) => lastClubOf(data.results, t)));
  const clubIdeas = club.trim().length < 2 ? [] : met.filter((m) => nameKey(m.name).includes(nameKey(club)) && m.name !== club).slice(0, 3);
  const tagIdeas = typed.trim().length < 2 ? [] : knownTags.filter((t) => nameKey(t).includes(nameKey(typed)) && !tags.includes(t)).slice(0, 3);
  const name = club.trim() || guess || '';

  const photo = usePhoto(async (url, reader, onProgress) => {
    setTags([]); setUnsure([]); setClub('');
    const found = readLobby(await reader.words(url, onProgress), [data.me, ...data.teammates], knownTags, met.map((m) => m.name), data.club);
    setTags(found.tags); setUnsure(found.unsure); setClub(found.clubName ?? '');
    return found.tags.length || found.unsure.length || found.clubName ? 'Check the names before you continue.' : 'No names found. Fill the picture with the TV and hold the phone straight, or type them below.';
  });

  const add = (tag: string) => { setTags((t) => addTag(t, tag)); setTyped(''); };
  function open() {
    const players = addTag(tags, typed);
    update((d) => ({ ...d, current: { name, players, at: Date.now() } }));
    photo.clear(); setTags([]); setUnsure([]); setClub(''); setTyped('');
    router.push({ pathname: '/club/[name]', params: { name, players: JSON.stringify(players) } });
  }

  return (
    <Screen title="Scout the lobby">
      {now && (
        <Board>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Crest name={now.name} size={46} />
            <View style={{ flex: 1, alignItems: 'flex-start' }}>
              <BoardText small>Playing now</BoardText>
              <Text numberOfLines={2} style={{ color: board.lit, fontFamily: display, fontSize: 28, lineHeight: 32 }}>{now.name}</Text>
            </View>
          </View>
          <Button label="Save the score" onBoard onPress={() => router.push({ pathname: '/result', params: { opponent: now.name, players: JSON.stringify(now.players), then: 'club' } })} />
          <Button label="See what we know" kind="plain" onBoard onPress={() => router.push({ pathname: '/club/[name]', params: { name: now.name, players: JSON.stringify(now.players) } })} />
          <Button label="Not playing them" kind="quiet" onBoard onPress={() => update((d) => ({ ...d, current: null }))} />
        </Board>
      )}
      <PhotoPicker photo={photo} camera="Photograph the lobby" />

      <Field label={now ? 'Facing someone else?' : 'Who are you facing?'} value={club} onChangeText={setClub} placeholder="Club name" maxLength={40} autoCorrect={false} returnKeyType="go" onSubmitEditing={() => name && open()} />
      {clubIdeas.length > 0 && <List>{clubIdeas.map((m) => <Row key={m.name} title={m.name} onPress={() => setClub(m.name)} />)}</List>}
      <Field label="Their players (optional)" value={typed} onChangeText={setTyped} placeholder="Add a gamertag" autoCapitalize="none" autoCorrect={false} returnKeyType="done" onSubmitEditing={() => add(typed)} submitBehavior="submit" />
      {tagIdeas.length > 0 && <List>{tagIdeas.map((t) => <Row key={t} title={t} detail={`Met with ${lastClubOf(data.results, t)}`} right={<Ionicons name="add" size={20} color={c.accent} />} onPress={() => add(t)} />)}</List>}
      {tags.length > 0 && <Chips label="Remove" icon="close" items={tags} onPress={(t) => setTags((x) => x.filter((y) => y !== t))} />}
      {unsure.length > 0 && <><P muted>Also read from the photo. Tap any that are gamertags.</P>
        <Chips label="Add" icon="add" items={unsure} onPress={(t) => { add(t); setUnsure((x) => x.filter((y) => y !== t)); }} /></>}
      {guess && <Notice>{`These players were last with ${guess}, so that’s the club you’ll see.`}</Notice>}
      <Button label="Show what we know" kind={now ? 'plain' : 'main'} disabled={!name} onPress={open} />

      <TeamCard />
      {met.length > 0 ? <><H>Recent opponents</H><List>{met.slice(0, 4).map((m) => <ClubRow key={m.name} club={m} />)}</List></>
        : !now && <P muted>Look up a club before the game and save the score after. Next time you meet, you’ll know what to expect.</P>}
    </Screen>
  );
}
