import { useLocalSearchParams, useRouter } from 'expo-router';
import { Share, Text, View } from 'react-native';
import { against, nameKey, playersMet, playerTotals, recordText, tally, withPlayer } from '../../lib/analysis';
import { server } from '../../lib/server';
import { addTag, clubNote, playerNote } from '../../lib/store';
import { useData } from '../../ui/DataProvider';
import { count, day } from '../../ui/format';
import { useLookup } from '../../ui/hooks';
import { Button, H, List, Loading, NoteEditor, Notice, P, Row, Screen } from '../../ui/kit';
import { RecordCard, ResultRow, savePct, Score } from '../../ui/parts';
import { display, white } from '../../ui/palette';
import { Crest, Puck, sameClub } from '../../ui/rink';

const readPlayers = (json?: string): string[] => { try { const v: unknown = JSON.parse(json ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } };

export default function ClubScreen() {
  const router = useRouter();
  const { name, players: json } = useLocalSearchParams<{ name: string; players?: string }>();
  const { data } = useData();
  const games = against(data.results, name);
  const tonight = readPlayers(json);
  const others = playersMet(games).filter((t) => !tonight.some((x) => nameKey(x) === nameKey(t)));
  const note = data.notes[clubNote(name)];

  const share = () => Share.share({ message: [`Facing ${name}`, games.length ? `Us against them: ${recordText(tally(games))}` : 'We haven’t met them before', note,
    ...tonight.flatMap((t) => (data.notes[playerNote(t)] ? [`${t}: ${data.notes[playerNote(t)]}`] : []))].filter(Boolean).join('\n') }).catch(() => {});
  const totals = new Map(playerTotals(data.results, 'them').map((p) => [nameKey(p.tag), p]));
  const faced = (t: string) => {
    const times = withPlayer(data.results, t).length;
    const p = totals.get(nameKey(t));
    return [times ? `Faced ${count(times, 'time')}` : 'First meeting', p && (p.inGoal === p.games ? `${savePct(p)} saved` : `${p.goals} G, ${p.assists} A`)].filter(Boolean).join(' · ');
  };
  const player = (t: string) => <Row key={t} title={t} detail={[faced(t), data.notes[playerNote(t)]].filter(Boolean).join('\n')}
    onPress={() => router.push({ pathname: '/player/[tag]', params: { tag: t } })} />;

  return (
    <Screen hero={
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Crest name={name} size={56} own={sameClub(name, data.club)} />
        <Text accessibilityRole="header" style={{ flex: 1, color: white, fontFamily: display, fontSize: 34, lineHeight: 38 }}>{name}</Text>
      </View>}>
      <H>You against them</H>
      {games.length ? <RecordCard games={games} detail={count(games.length, 'game')} /> : <P muted>You haven’t saved a game against them yet.</P>}
      <Button label="Save a match" icon="add" onPress={() => router.push({ pathname: '/result', params: { opponent: name, players: JSON.stringify(tonight) } })} />
      <NoteEditor storeKey={clubNote(name)} placeholder="What works against them?" />
      {tonight.length > 0 && <><H>In this lobby</H><List>{tonight.map(player)}</List></>}
      {games.length > 0 && <><H>Your games</H><List>{games.map((g) => <ResultRow key={g.id} result={g} showOpponent={false} />)}</List></>}
      {server && <SharedRecord name={name} />}
      {others.length > 0 && <><H>Players you’ve met</H><List>{others.reduce(addTag, []).map(player)}</List></>}
      <Button label="Send to your team" icon="share-outline" kind="plain" onPress={share} />
    </Screen>
  );
}

function SharedRecord({ name }: { name: string }) {
  const { value: games, failed } = useLookup(nameKey(name), () => server!.clubGames(name));
  return (
    <>
      <H>Shared record</H>
      {failed ? <Notice>The shared record couldn’t be loaded. Your own matches are still here.</Notice>
        : !games ? <Loading />
          : !games.length ? <P muted>Nobody has shared a match with them yet.</P>
            : <>
              <RecordCard games={games} detail={`${count(games.length, 'shared match', 'shared matches')}, ${games.filter((g) => g.confirmed).length} confirmed`} />
              <List>{games.slice(0, 5).map((g, i) => <Row key={`${g.playedAt}-${i}`} title={g.opponent} detail={`${day(g.playedAt)}${g.confirmed ? ' · confirmed by both clubs' : ''}`} left={<Puck {...g} />} right={<Score {...g} />} />)}</List>
              <P muted>Scores are entered by players. Confirmed means both clubs saved the same result.</P>
            </>}
    </>
  );
}
