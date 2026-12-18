import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { clubsMet, nameKey } from '../lib/analysis';
import { server } from '../lib/server';
import { addTag, deleteResult, newId, saveResult } from '../lib/store';
import type { SavedResult } from '../lib/types';
import { Chips } from '../ui/Chips';
import { useData } from '../ui/DataProvider';
import { day } from '../ui/format';
import { Button, Card, ConfirmDelete, Field, List, Notice, P, Row, Screen } from '../ui/kit';
import { c } from '../ui/theme';

const DAY = 86_400_000;
const parse = (json?: string): string[] => { try { const v: unknown = JSON.parse(json ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } };

export default function MatchForm() {
  const router = useRouter();
  const q = useLocalSearchParams<{ edit?: string; opponent?: string; players?: string }>();
  const { data, update } = useData();
  // Read once: after a delete the match is gone, but this screen is still closing.
  const [old] = useState(() => data.results.find((r) => r.id === q.edit));
  const [name, setName] = useState(old?.opponentName ?? q.opponent ?? '');
  const [us, setUs] = useState(old?.us ?? 0);
  const [them, setThem] = useState(old?.them ?? 0);
  const [overtime, setOvertime] = useState(old?.overtime ?? false);
  const [playedAt, setPlayedAt] = useState(old?.playedAt ?? Date.now());
  const [note, setNote] = useState(old?.note ?? '');
  const [players, setPlayers] = useState(old?.players ?? parse(q.players));
  const [tag, setTag] = useState('');
  const ideas = name.trim().length < 2 ? [] : clubsMet(data.results).filter((m) => nameKey(m.name).includes(nameKey(name)) && nameKey(m.name) !== nameKey(name)).slice(0, 3);

  const problem = !name.trim() ? 'Add the opponent’s name.' : data.club.trim() && nameKey(name) === nameKey(data.club) ? 'That’s your own club.'
    : us === them ? 'A game can’t end level. Change the score.' : overtime && Math.abs(us - them) !== 1 ? 'An overtime game is decided by one goal.' : null;
  const addPlayer = () => { setPlayers((p) => addTag(p, tag)); setTag(''); };

  function save() {
    const match: SavedResult = {
      id: old?.id ?? newId(), club: old?.club || data.club.trim(), opponentName: name.trim().replace(/\s+/g, ' '), us, them, overtime, playedAt,
      note: note.trim(), players: addTag(players, tag), own: old?.own ?? true, shared: old?.shared ?? null,
    };
    update((d) => saveResult(d, match));
    if (server && !old && data.sharing === 'unasked') router.replace('/share'); else router.back();
  }
  return (
    <Screen>
      <Stack.Screen options={{ title: old ? 'Edit match' : 'Save a match' }} />
      <Field label="Opponent" value={name} onChangeText={setName} placeholder="Club name" maxLength={40} autoCorrect={false} />
      {ideas.length > 0 && <List>{ideas.map((m) => <Row key={m.name} title={m.name} onPress={() => setName(m.name)} />)}</List>}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Goals label="Us" value={us} onChange={setUs} /><Goals label="Them" value={them} onChange={setThem} />
      </View>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <P>Decided in overtime</P>
          <Switch accessibilityLabel="Decided in overtime" value={overtime} onValueChange={setOvertime} trackColor={{ true: c.ice, false: c.line }} thumbColor={c.text} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <P>{`Played: ${day(playedAt)}`}</P>
          <View style={{ flexDirection: 'row' }}>
            <Round icon="chevron-back" label="Earlier day" onPress={() => setPlayedAt((t) => t - DAY)} />
            <Round icon="chevron-forward" label="Later day" disabled={playedAt + DAY > Date.now() + 60_000} onPress={() => setPlayedAt((t) => Math.min(Date.now(), t + DAY))} />
          </View>
        </View>
      </Card>
      {problem && (us > 0 || them > 0 || !!old) && <Notice>{problem}</Notice>}
      <Button label={old ? 'Save changes' : 'Save match'} disabled={!!problem} onPress={save} />
      <P muted>Optional, and only on this phone:</P>
      <Field label="Note" value={note} onChangeText={setNote} placeholder="What decided it?" multiline />
      <Field label="Opposing players" value={tag} onChangeText={setTag} placeholder="Add a gamertag" autoCapitalize="none" autoCorrect={false} returnKeyType="done" onSubmitEditing={addPlayer} submitBehavior="submit" />
      {players.length > 0 && <Chips label="Remove" icon="close" items={players} onPress={(t) => setPlayers((p) => p.filter((x) => x !== t))} />}
      {old && <ConfirmDelete label="Delete match" question={`Delete this match? It also leaves your record against them${old.shared ? ', and the shared record' : ''}.`} onConfirm={() => { update((d) => deleteResult(d, old.id)); router.back(); }} />}
    </Screen>
  );
}
function Goals({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <View style={{ flex: 1, backgroundColor: c.card, borderRadius: 14, padding: 12, alignItems: 'center' }}>
      <P muted>{label}</P>
      <Text accessibilityLabel={`${label}: ${value} goals`} style={{ color: c.text, fontSize: 48, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{value}</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Round icon="remove" label={`${label}, one goal fewer`} disabled={value === 0} onPress={() => onChange(value - 1)} />
        <Round icon="add" label={`${label}, one goal more`} disabled={value === 99} onPress={() => onChange(value + 1)} />
      </View>
    </View>
  );
}
const Round = ({ icon, label, onPress, disabled }: { icon: 'add' | 'remove' | 'chevron-back' | 'chevron-forward'; label: string; onPress: () => void; disabled?: boolean }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, backgroundColor: pressed ? c.line : c.raised, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1, marginLeft: icon.startsWith('chevron') ? 8 : 0 })}>
    <Ionicons name={icon} size={24} color={c.text} />
  </Pressable>
);
