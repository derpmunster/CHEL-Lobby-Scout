import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image } from 'react-native';
import { clubsMet, lastClubOf, nameKey, playersMet } from '../../lib/analysis';
import { likelyClub, readLobby } from '../../lib/lobby';
import { readPhoto } from '../../lib/ocr';
import { addTag } from '../../lib/store';
import { Chips } from '../../ui/Chips';
import { useData } from '../../ui/DataProvider';
import { Button, Field, H, List, Loading, Notice, P, Row, Screen } from '../../ui/kit';
import { ClubRow } from '../../ui/parts';
import { c } from '../../ui/theme';

export default function Scout() {
  const router = useRouter();
  const { data } = useData();
  const [photo, setPhoto] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState('');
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

  async function pick(from: 'camera' | 'library') {
    setMessage('');
    if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
      setMessage('Camera access is off. Allow it in your phone settings, or choose a screenshot instead.');
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    const picked = from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (picked.canceled) return;
    const { uri } = picked.assets[0];
    setPhoto(uri); setReading(true); setTags([]); setUnsure([]); setClub('');
    try {
      const lines = await readPhoto(uri);
      if (!lines) { setMessage('This version can’t read photos yet. Type the names you see below.'); return; }
      const found = readLobby(lines, knownTags, met.map((m) => m.name), data.teammates, data.club);
      setTags(found.tags); setUnsure(found.unsure); setClub(found.clubName ?? '');
      setMessage(found.tags.length || found.unsure.length || found.clubName ? 'Check the names before you continue.' : 'No names found. Try a straighter, closer photo, or type them below.');
    } catch {
      setMessage('The photo could not be read. Try again, or type the names below.');
    } finally {
      setReading(false);
    }
  }

  const add = (tag: string) => { setTags((t) => addTag(t, tag)); setTyped(''); };
  function open() {
    const players = addTag(tags, typed);
    setPhoto(null); setTags([]); setUnsure([]); setClub(''); setTyped(''); setMessage('');
    router.push({ pathname: '/club/[name]', params: { name, players: JSON.stringify(players) } });
  }

  return (
    <Screen title="Scout the lobby">
      <Field label="Who are you facing?" value={club} onChangeText={setClub} placeholder="Club name" maxLength={40} autoCorrect={false} />
      {clubIdeas.length > 0 && <List>{clubIdeas.map((m) => <Row key={m.name} title={m.name} onPress={() => setClub(m.name)} />)}</List>}
      {guess && <Notice>{`These players were last with ${guess}, so that’s the club you’ll see.`}</Notice>}
      <Button label="Show what we know" disabled={!name} onPress={open} />

      <H>Players in the lobby</H>
      <P muted>Optional. Add the names you want to remember.</P>
      <Button label="Take a photo" icon="camera" kind="plain" onPress={() => pick('camera')} />
      <Button label="Choose a screenshot" icon="image-outline" kind="plain" onPress={() => pick('library')} />
      {photo && <Image source={{ uri: photo }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 14, backgroundColor: c.card }} resizeMode="contain" accessibilityLabel="Your lobby photo" />}
      {reading && <Loading />}
      {!!message && <Notice>{message}</Notice>}
      <Field label="Add a gamertag" value={typed} onChangeText={setTyped} placeholder="Type a name" autoCapitalize="none" autoCorrect={false} returnKeyType="done" onSubmitEditing={() => add(typed)} submitBehavior="submit" />
      {tagIdeas.length > 0 && <List>{tagIdeas.map((t) => <Row key={t} title={t} detail={`Met with ${lastClubOf(data.results, t)}`} right={<Ionicons name="add" size={20} color={c.ice} />} onPress={() => add(t)} />)}</List>}
      {tags.length > 0 && <Chips label="Remove" icon="close" items={tags} onPress={(t) => setTags((x) => x.filter((y) => y !== t))} />}
      {unsure.length > 0 && <><P muted>Also read from the photo. Tap any that are gamertags.</P>
        <Chips label="Add" icon="add" items={unsure} onPress={(t) => { add(t); setUnsure((x) => x.filter((y) => y !== t)); }} /></>}

      {met.length > 0 && <><H>Recent opponents</H><List>{met.slice(0, 4).map((m) => <ClubRow key={m.name} club={m} />)}</List></>}
    </Screen>
  );
}
