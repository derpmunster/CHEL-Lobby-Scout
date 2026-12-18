import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { stats } from '../data/source';
import { addTag, mergeData, parseData } from '../lib/store';
import { pickBackup } from './backup';
import { useData } from './DataProvider';
import { useLookup } from './hooks';
import { Button, Field, H, List, Notice, P, Row } from './kit';
import { c } from './theme';

/** Club and teammates. Changes save as you type. `draft` is the gamertag being typed, so the screen can save it on Continue. */
export function TeamForm({ suggestClubs, draft, setDraft }: { suggestClubs: boolean; draft: string; setDraft: (t: string) => void }) {
  const { data, update } = useData();
  const { id, name } = data.myClub;
  const found = useLookup(`${suggestClubs}:${name.trim().toLowerCase()}`, () => (!suggestClubs || name.trim().length < 2 ? Promise.resolve([]) : stats.searchClubs(name)));
  const suggestions = id ? [] : (found.value ?? []).slice(0, 4);

  async function choose(clubId: string, clubName: string) {
    const club = await stats.getClub(clubId);
    update((d) => ({ ...d, myClub: { id: clubId, name: clubName }, teammates: [...new Set([...d.teammates, ...(club?.memberTags ?? [])])] }));
  }
  const addMate = () => {
    update((d) => ({ ...d, teammates: addTag(d.teammates, draft) }));
    setDraft('');
  };
  return (
    <>
      <Field label="Your club" value={name} placeholder="Club name" autoCorrect={false} onChangeText={(t) => update((d) => ({ ...d, myClub: { id: null, name: t } }))} />
      {suggestions.length > 0 && <List>{suggestions.map((x) => <Row key={x.id} title={x.name} detail={`Division ${x.division}`} onPress={() => choose(x.id, x.name)} />)}</List>}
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
      setMessage({ text: added ? `Added ${added} new ${added === 1 ? 'result' : 'results'}.` : 'Backup added. It had no new results.' });
    } catch { setMessage({ text: 'That file isn’t a Lobby Scout backup.', bad: true }); }
  }
  return <>{message && <Notice tone={message.bad ? 'bad' : 'info'}>{message.text}</Notice>}<Button label="Add from a backup" icon="download-outline" kind="plain" onPress={bringIn} /></>;
}
