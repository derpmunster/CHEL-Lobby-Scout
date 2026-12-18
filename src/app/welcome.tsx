import { useState } from 'react';
import { stats } from '../data/source';
import { addTag } from '../lib/store';
import { useData } from '../ui/DataProvider';
import { Button, H, P, Screen } from '../ui/kit';
import { ImportBackup, TeamForm } from '../ui/TeamForm';

/** Shown on first launch until the user continues or skips. The root layout then swaps in the tabs. */
export default function Welcome() {
  const { data, update } = useData();
  const [draft, setDraft] = useState('');
  const finish = () => update((d) => ({ ...d, onboarded: true, teammates: addTag(d.teammates, draft), myClub: { ...d.myClub, name: d.myClub.name.trim() } }));
  return (
    <Screen title="Set up your team">
      <P>Tell Lobby Scout who you play with. You can change this later in the Team tab.</P>
      {/* Made-up sample clubs would only confuse someone typing their real one. */}
      <TeamForm suggestClubs={!stats.isSample} draft={draft} setDraft={setDraft} />
      <Button label="Continue" disabled={!data.myClub.name.trim()} onPress={finish} />
      <Button label="Skip for now" kind="plain" onPress={finish} />
      <H>Does a teammate already use it?</H>
      <P muted>Ask them to send a backup from their Team tab. Adding it fills in your team, results and notes.</P>
      <ImportBackup />
    </Screen>
  );
}
