import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { addTag, mergeData, parseData } from '../lib/store';
import { pickBackup } from './backup';
import { useData } from './DataProvider';
import { count } from './format';
import { Button, Field, H, List, Notice, P, Row } from './kit';
import { c } from './theme';

/** Club and teammates. Changes save as you type. `draft` is the gamertag being typed, so the screen can save it on Continue. */
export function TeamForm({ draft, setDraft }: { draft: string; setDraft: (t: string) => void }) {
  const { data, update } = useData();
  const addMate = () => { update((d) => ({ ...d, teammates: addTag(d.teammates, draft) })); setDraft(''); };
  return (
    <>
      <Field label="Your club" value={data.club} placeholder="Club name" maxLength={40} autoCorrect={false} onChangeText={(club) => update((d) => ({ ...d, club }))} />
      <H>Your players</H>
      <P muted>Add yourself and your teammates. Scans skip these names, so you only see opponents.</P>
      <Field label="Add a gamertag" value={draft} onChangeText={setDraft} placeholder="Gamertag" autoCapitalize="none" autoCorrect={false} onSubmitEditing={addMate} submitBehavior="submit" returnKeyType="done" />
      <Button label="Add player" icon="add" kind="plain" disabled={!draft.trim()} onPress={addMate} />
      {data.teammates.length > 0 && <List>{data.teammates.map((t) => <Row key={t} title={t} right={
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${t}`} hitSlop={8} style={{ padding: 8 }} onPress={() => update((d) => ({ ...d, teammates: d.teammates.filter((x) => x !== t) }))}>
          <Ionicons name="close" size={20} color={c.muted} /></Pressable>} />)}</List>}
    </>
  );
}

export function ImportBackup() {
  const { data, update } = useData();
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  async function bringIn() {
    try {
      const text = await pickBackup();
      if (text === null) return;
      const theirs = parseData(text);
      const added = mergeData(data, theirs).results.length - data.results.length;
      update((d) => mergeData(d, theirs));
      setMessage({ text: added ? `Added ${count(added, 'match', 'matches')}.` : 'Backup added. It had no new matches.' });
    } catch { setMessage({ text: 'That file isn’t a Lobby Scout backup.', bad: true }); }
  }
  return <>{message && <Notice tone={message.bad ? 'bad' : 'info'}>{message.text}</Notice>}<Button label="Add from a backup" icon="download-outline" kind="plain" onPress={bringIn} /></>;
}
