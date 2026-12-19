import { useState } from 'react';
import { useData } from './DataProvider';
import { Button, Card, H, P } from './kit';
import { Teammates } from './TeamForm';

/** Asks for teammates once, after the first saved match. Never shown to someone who already has them. */
export function TeamCard() {
  const { data, update } = useData();
  const [open, setOpen] = useState(false);
  if (data.teamAsked || !data.club.trim() || !data.results.length || (!open && data.teammates.length > 0)) return null;
  const done = () => update((d) => ({ ...d, teamAsked: true }));
  return (
    <Card>
      <H flush>{`Who else plays for ${data.club.trim()}?`}</H>
      {open ? <Teammates onDone={done} /> : <>
        <P muted>With their names saved, lobby photos only pick out opponents.</P>
        <Button label="Add teammates" icon="add" kind="plain" onPress={() => setOpen(true)} />
        <Button label="Not now" kind="quiet" onPress={done} />
      </>}
    </Card>
  );
}
