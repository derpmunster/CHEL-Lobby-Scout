import { useRouter } from 'expo-router';
import { useState } from 'react';
import { clubsMet, nameKey } from '../../lib/analysis';
import { server } from '../../lib/server';
import { useData } from '../../ui/DataProvider';
import { Field, List, P, Row, Screen } from '../../ui/kit';
import { ClubRow } from '../../ui/parts';

export default function Clubs() {
  const router = useRouter();
  const { data } = useData();
  const [text, setText] = useState('');
  const met = clubsMet(data.results);
  const shown = met.filter((m) => nameKey(m.name).includes(nameKey(text)));
  const other = text.trim().length > 1 && !met.some((m) => nameKey(m.name) === nameKey(text));
  return (
    <Screen title="Clubs">
      <Field label="Find a club" value={text} onChangeText={setText} placeholder="Club name" maxLength={40} autoCorrect={false} clearButtonMode="while-editing" />
      {!met.length && !text.trim() && <P muted>Clubs you’ve played show up here, with your record against each.</P>}
      {shown.length > 0 && <List>{shown.map((m) => <ClubRow key={m.name} club={m} />)}</List>}
      {other && <List><Row title={`Open “${text.trim()}”`} detail={server ? 'Not played yet. Check the shared record.' : 'Not played yet'} onPress={() => router.push({ pathname: '/club/[name]', params: { name: text.trim() } })} /></List>}
    </Screen>
  );
}
