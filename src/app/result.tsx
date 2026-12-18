import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { stats } from '../data/source';
import { newId } from '../lib/store';
import type { SavedResult } from '../lib/types';
import { useData } from '../ui/DataProvider';
import { day } from '../ui/format';
import { useLookup } from '../ui/hooks';
import { Button, Card, ConfirmDelete, Field, List, Notice, P, Row, Screen } from '../ui/kit';
import { c } from '../ui/theme';

const DAY = 86_400_000;
export default function ResultForm() {
  const router = useRouter();
  const q = useLocalSearchParams<{ edit?: string; opponent?: string; name?: string }>();
  const { data, update } = useData();
  const old = data.results.find((r) => r.id === q.edit);
  const [name, setName] = useState(old?.opponentName ?? q.name ?? '');
  const [clubId, setClubId] = useState<string | null>(old ? old.clubId : q.opponent && !q.opponent.startsWith('name:') ? q.opponent : null);
  const [us, setUs] = useState(old?.us ?? 0);
  const [them, setThem] = useState(old?.them ?? 0);
  const [overtime, setOvertime] = useState(old?.overtime ?? false);
  const [playedAt, setPlayedAt] = useState(old?.playedAt ?? Date.now());
  const [note, setNote] = useState(old?.note ?? '');
  const found = useLookup(name.trim().toLowerCase(), () => (name.trim().length < 2 ? Promise.resolve([]) : stats.searchClubs(name)));
  const suggestions = clubId ? [] : (found.value ?? []).filter((x) => x.id !== data.myClub.id).slice(0, 4);

  const problem = !name.trim() ? 'Add the opponent’s name.' : us === them ? 'A game can’t end level. Change the score.'
    : overtime && Math.abs(us - them) !== 1 ? 'An overtime game is decided by one goal.' : null;

  function save() {
    const result: SavedResult = { id: old?.id ?? newId(), clubId, opponentName: name.trim(), us, them, overtime, playedAt, note: note.trim() };
    update((d) => ({ ...d, results: old ? d.results.map((r) => (r.id === old.id ? result : r)) : [...d.results, result] }));
    router.back();
  }
  return (
    <Screen>
      <Stack.Screen options={{ title: old ? 'Edit result' : 'Save a result' }} />
      <Field label="Opponent" value={name} onChangeText={(t) => { setName(t); setClubId(null); }} placeholder="Club name" autoCorrect={false} />
      {suggestions.length > 0 && <List>{suggestions.map((x) => <Row key={x.id} title={x.name} detail={`Division ${x.division}`} onPress={() => { setName(x.name); setClubId(x.id); }} />)}</List>}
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
      <Field label="Note" value={note} onChangeText={setNote} placeholder="What decided it?" multiline />
      {problem && (us > 0 || them > 0 || !!old) && <Notice>{problem}</Notice>}
      <Button label={old ? 'Save changes' : 'Save result'} disabled={!!problem} onPress={save} />
      {old && <ConfirmDelete label="Delete result" question="Delete this result? It also leaves your record against them." onConfirm={() => { update((d) => ({ ...d, results: d.results.filter((r) => r.id !== old.id) })); router.back(); }} />}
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
