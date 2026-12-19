import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { addTag, mergeData, parseData } from '../lib/store';
import { pickBackup } from './backup';
import { useData } from './DataProvider';
import { count } from './format';
import { Button, Field, List, Notice, Row } from './kit';
import { useTheme } from './theme';

/** Teammates' gamertags, added one at a time. With `onDone` it ends in a Done button that also keeps a half-typed name. */
export function Teammates({ onDone }: { onDone?: () => void }) {
  const c = useTheme();
  const { data, update } = useData();
  const [draft, setDraft] = useState('');
  const addMate = () => { update((d) => ({ ...d, teammates: addTag(d.teammates, draft) })); setDraft(''); };
  return (
    <>
      <Field label="Add a teammate" value={draft} onChangeText={setDraft} placeholder="Gamertag" autoCapitalize="none" autoCorrect={false} onSubmitEditing={addMate} submitBehavior="submit" returnKeyType="done" />
      <Button label="Add teammate" icon="add" kind="plain" disabled={!draft.trim()} onPress={addMate} />
      {data.teammates.length > 0 && <List>{data.teammates.map((t) => <Row key={t} title={t} right={
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${t}`} hitSlop={8} style={{ padding: 8 }} onPress={() => update((d) => ({ ...d, teammates: d.teammates.filter((x) => x !== t) }))}>
          <Ionicons name="close" size={20} color={c.muted} /></Pressable>} />)}</List>}
      {onDone && <Button label="Done" onPress={() => { addMate(); onDone(); }} />}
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
