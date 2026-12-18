import { useState } from 'react';
import { exportBackup } from '../../ui/backup';
import { useData } from '../../ui/DataProvider';
import { Button, H, Notice, P, Screen } from '../../ui/kit';
import { ImportBackup, TeamForm } from '../../ui/TeamForm';

export default function Team() {
  const { data } = useData();
  const [draft, setDraft] = useState('');
  const [failed, setFailed] = useState(false);
  const send = () => { setFailed(false); exportBackup(JSON.stringify(data)).catch(() => setFailed(true)); };
  return (
    <Screen title="Your team" sample>
      <TeamForm suggestClubs draft={draft} setDraft={setDraft} />
      <H>Backup and sharing</H>
      <P muted>Everything is stored on this phone. Send a backup to a teammate, and they can add your results and notes to theirs.</P>
      {failed && <Notice tone="bad">The backup could not be shared.</Notice>}
      <Button label="Send a backup" icon="share-outline" kind="plain" onPress={send} />
      <ImportBackup />
      <P muted>Not affiliated with or endorsed by Electronic Arts or the NHL.</P>
    </Screen>
  );
}
