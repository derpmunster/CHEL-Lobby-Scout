import * as ImagePicker from 'expo-image-picker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { stats } from '../../data/source';
import { likelyClub, readLobby } from '../../lib/lobby';
import { readPhoto } from '../../lib/ocr';
import { newId } from '../../lib/store';
import type { Club, Player } from '../../lib/types';
import { useData } from '../../ui/DataProvider';
import { day } from '../../ui/format';
import { useLookup } from '../../ui/hooks';
import { Button, Field, H, List, Loading, Notice, P, Row, Screen } from '../../ui/kit';
import { c } from '../../ui/theme';

const add = (list: string[], tag: string) => (list.some((t) => t.toLowerCase() === tag.toLowerCase()) ? list : [...list, tag]);

export default function Scan() {
  const router = useRouter();
  const { data, update } = useData();
  const [photo, setPhoto] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [unsure, setUnsure] = useState<string[]>([]);
  const [clubName, setClubName] = useState('');
  const [typed, setTyped] = useState('');
  const matches = useLookup<Player[]>(typed.trim().toLowerCase(), () => (typed.trim().length < 2 ? Promise.resolve([]) : stats.searchPlayers(typed)));
  const clubMatches = useLookup<Club[]>(clubName.trim().toLowerCase(), () => (clubName.trim().length < 2 ? Promise.resolve([]) : stats.searchClubs(clubName)));

  async function pick(from: 'camera' | 'library') {
    setMessage('');
    if (from === 'camera') {
      const { granted } = await ImagePicker.requestCameraPermissionsAsync();
      if (!granted) { setMessage('Camera access is off. Allow it in your phone settings, or choose a photo instead.'); return; }
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    const picked = from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (picked.canceled) return;
    const uri = picked.assets[0].uri;
    setPhoto(uri); setReading(true); setTags([]); setUnsure([]); setClubName('');
    try {
      const lines = await readPhoto(uri);
      if (!lines) { setMessage('This version can’t read photos yet. Type the names you see below.'); return; }
      const [players, clubs] = await Promise.all([stats.searchPlayers(''), stats.searchClubs('')]);
      const knownTags = [...new Set([...players.map((p) => p.gamertag), ...data.seenPlayers])];
      const knownClubs = [...new Set([...clubs.map((x) => x.name), ...data.results.map((r) => r.opponentName)])];
      const found = readLobby(lines, knownTags, knownClubs, data.teammates, data.myClub.name);
      setTags(found.tags); setUnsure(found.unsure); setClubName(found.clubName ?? '');
      setMessage(found.tags.length || found.unsure.length ? 'Check the names before you continue.' : 'No names found. Try a straighter, closer photo, or type them below.');
    } catch {
      setMessage('The photo could not be read. Try again, or type the names below.');
    } finally {
      setReading(false);
    }
  }

  async function report() {
    const players = await Promise.all(tags.map((t) => stats.getPlayer(t)));
    const name = clubName.trim();
    const named = name ? (await stats.searchClubs(name)).find((x) => x.name.toLowerCase() === name.toLowerCase()) : null;
    const guess = name ? null : likelyClub(players.map((p) => p?.clubId ?? null), data.myClub.id);
    const clubId = named?.id ?? guess;
    const scan = { id: newId(), at: Date.now(), clubId: clubId ?? (name ? `name:${name}` : null), tags };
    update((d) => ({
      ...d, scans: [scan, ...d.scans].slice(0, 30),
      seenPlayers: tags.reduce(add, d.seenPlayers), seenClubs: clubId ? [...new Set([...d.seenClubs, clubId])] : d.seenClubs,
    }));
    setPhoto(null); setTags([]); setUnsure([]); setClubName(''); setMessage('');
    router.push({ pathname: '/report', params: { scan: scan.id } });
  }

  const addTag = (tag: string) => { setTags((t) => add(t, tag)); setTyped(''); };
  const suggestions = (matches.value ?? []).filter((p) => !tags.includes(p.gamertag)).slice(0, 4);
  const clubSuggestions = (clubMatches.value ?? []).filter((x) => x.name !== clubName && x.id !== data.myClub.id).slice(0, 3);

  return (
    <Screen title="Scout the lobby" sample>
      <Button label="Take a photo" icon="camera" onPress={() => pick('camera')} />
      <Button label="Choose a screenshot" icon="image-outline" kind="plain" onPress={() => pick('library')} />
      {photo && <Image source={{ uri: photo }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 14, backgroundColor: c.card }} resizeMode="contain" accessibilityLabel="Your lobby photo" />}
      {reading && <Loading />}
      {!!message && <Notice>{message}</Notice>}

      <H>Who are you facing?</H>
      <Field label="Club name" value={clubName} onChangeText={setClubName} placeholder="Leave empty to work it out from the players" autoCorrect={false} />
      {clubSuggestions.length > 0 && <List>{clubSuggestions.map((x) => <Row key={x.id} title={x.name} detail={`Division ${x.division}`} onPress={() => setClubName(x.name)} />)}</List>}
      <Field label="Add a gamertag" value={typed} onChangeText={setTyped} placeholder="Type a name" autoCapitalize="none" autoCorrect={false} returnKeyType="done"
        onSubmitEditing={() => typed.trim() && addTag(typed.trim())} submitBehavior="submit" />
      {typed.trim().length >= 2 && (
        <List>
          {suggestions.map((p) => <Row key={p.gamertag} title={p.gamertag} detail={p.position} right={<Ionicons name="add" size={20} color={c.ice} />} onPress={() => addTag(p.gamertag)} />)}
          {!suggestions.some((p) => p.gamertag.toLowerCase() === typed.trim().toLowerCase()) && <Row title={`Add “${typed.trim()}”`} detail="No stats found for this name" onPress={() => addTag(typed.trim())} />}
        </List>
      )}
      {tags.length > 0 && <Chips label="Remove" icon="close" items={tags} onPress={(t) => setTags((x) => x.filter((y) => y !== t))} />}
      {unsure.length > 0 && <><P muted>Also read from the photo. Tap any that are gamertags.</P>
        <Chips label="Add" icon="add" items={unsure} onPress={(t) => { addTag(t); setUnsure((x) => x.filter((y) => y !== t)); }} /></>}
      <Button label="Show the report" disabled={!tags.length && !clubName.trim()} onPress={report} />

      {data.scans.length > 0 && <><H>Recent lobbies</H><List>{data.scans.slice(0, 5).map((x) => <RecentScan key={x.id} scan={x} />)}</List></>}
    </Screen>
  );
}

function Chips({ items, onPress, icon, label }: { items: string[]; onPress: (t: string) => void; icon: 'add' | 'close'; label: string }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((t) => (
        <Pressable key={t} accessibilityRole="button" accessibilityLabel={`${label} ${t}`} onPress={() => onPress(t)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: icon === 'close' ? c.raised : 'transparent', borderWidth: 1, borderColor: c.line }}>
          <Text style={{ color: c.text, fontSize: 16 }}>{t}</Text><Ionicons name={icon} size={16} color={c.muted} />
        </Pressable>
      ))}
    </View>
  );
}

function RecentScan({ scan }: { scan: { id: string; at: number; clubId: string | null; tags: string[] } }) {
  const router = useRouter();
  const club = useLookup<string>(scan.clubId ?? '', async () => {
    if (!scan.clubId) return 'Mixed lobby';
    return scan.clubId.startsWith('name:') ? scan.clubId.slice(5) : (await stats.getClub(scan.clubId))?.name ?? 'Unknown club';
  });
  return <Row title={club.value ?? '…'} detail={[day(scan.at), scan.tags.length ? `${scan.tags.length} ${scan.tags.length === 1 ? 'player' : 'players'}` : ''].filter(Boolean).join(' · ')}
    onPress={() => router.push({ pathname: '/report', params: { scan: scan.id } })} />;
}
