import { useState } from 'react';
import { server } from '../../lib/server';
import { backupOf } from '../../lib/store';
import { exportBackup } from '../../ui/backup';
import { useData } from '../../ui/DataProvider';
import { Button, H, Notice, P, Screen } from '../../ui/kit';
import { ShareSettings } from '../../ui/Sharing';
import { ImportBackup, TeamForm } from '../../ui/TeamForm';

export default function Team() {
  const { data } = useData();
  const [draft, setDraft] = useState('');
  const [failed, setFailed] = useState(false);
  const send = () => { setFailed(false); exportBackup(JSON.stringify(backupOf(data))).catch(() => setFailed(true)); };
  return (
    <Screen title="Your team">
      <TeamForm draft={draft} setDraft={setDraft} />
      {server && <><H>Sharing scores</H><ShareSettings /></>}
      <H>Backup</H>
      <P muted>A backup has all your matches, players and notes. Send it only to people you trust, such as teammates, who can add it to theirs.</P>
      {failed && <Notice tone="bad">The backup could not be sent.</Notice>}
      <Button label="Send a backup" icon="share-outline" kind="plain" onPress={send} />
      <ImportBackup />
      <P muted>Not affiliated with or endorsed by Electronic Arts or the NHL.</P>
    </Screen>
  );
}
