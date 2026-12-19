import { useState } from 'react';
import { server } from '../../lib/server';
import { backupOf } from '../../lib/store';
import { exportBackup } from '../../ui/backup';
import { useData } from '../../ui/DataProvider';
import { Button, Field, H, Notice, P, Screen, Segments } from '../../ui/kit';
import { Jersey } from '../../ui/rink';
import { ShareSettings } from '../../ui/Sharing';
import { ImportBackup, Teammates } from '../../ui/TeamForm';

export default function Team() {
  const { data, update } = useData();
  const [failed, setFailed] = useState(false);
  const send = () => { setFailed(false); exportBackup(JSON.stringify(backupOf(data))).catch(() => setFailed(true)); };
  return (
    <Screen title="Your team" extra={<Jersey club={data.club} name={data.me} />}>
      <Field label="Club" value={data.club} placeholder="Your club’s name" maxLength={40} autoCorrect={false} onChangeText={(club) => update((d) => ({ ...d, club }))} />
      <Field label="Your gamertag" value={data.me} placeholder="Your name in the game" autoCapitalize="none" autoCorrect={false} onChangeText={(me) => update((d) => ({ ...d, me }))} />
      <H>Teammates</H>
      <Teammates />
      {server && <><H>Sharing scores</H><ShareSettings /></>}
      <H>Backup</H>
      <P muted>A backup has all your matches, players and notes. Send it only to people you trust, such as teammates, who can add it to theirs.</P>
      {failed && <Notice tone="bad">The backup could not be sent.</Notice>}
      <Button label="Send a backup" icon="share-outline" kind="plain" onPress={send} />
      <ImportBackup />
      <H>Look</H>
      <Segments label="Look" value={data.look} onChange={(look) => update((d) => ({ ...d, look }))} options={[['auto', 'Same as phone'], ['light', 'Light'], ['dark', 'Dark']]} />
      <P muted>Not affiliated with or endorsed by Electronic Arts or the NHL.</P>
    </Screen>
  );
}
