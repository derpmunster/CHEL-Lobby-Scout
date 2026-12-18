import { useState } from 'react';
import { addTag } from '../lib/store';
import { useData } from '../ui/DataProvider';
import { Button, H, P, Screen } from '../ui/kit';
import { ImportBackup, TeamForm } from '../ui/TeamForm';

/** Shown on first launch until the user continues or skips. The root layout then swaps in the tabs. */
export default function Welcome() {
  const { data, update } = useData();
  const [draft, setDraft] = useState('');
  const finish = () => update((d) => ({ ...d, onboarded: true, teammates: addTag(d.teammates, draft), club: d.club.trim() }));
  return (
    <Screen title="Set up your team">
      <P>Tell Lobby Scout who you play with. It stays on your phone, and you can change it later in the Team tab.</P>
      <TeamForm draft={draft} setDraft={setDraft} />
      <Button label="Continue" disabled={!data.club.trim()} onPress={finish} />
      <Button label="Skip for now" kind="plain" onPress={finish} />
      <H>Does a teammate already use it?</H>
      <P muted>Ask them to send a backup from their Team tab. Adding it fills in your team, matches and notes.</P>
      <ImportBackup />
    </Screen>
  );
}
