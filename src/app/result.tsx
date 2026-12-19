import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';
import { clubsMet, lastClubOf, nameKey, playersMet, sameMatch } from '../lib/analysis';
import { closest, likelyClub } from '../lib/lobby';
import { server } from '../lib/server';
import { addTag, deleteResult, newId, playingNow, saveResult } from '../lib/store';
import { finish, layout, ourSide, type Summary } from '../lib/summary';
import type { PlayerLine, SavedResult } from '../lib/types';
import { Chips } from '../ui/Chips';
import { useData } from '../ui/DataProvider';
import { day } from '../ui/format';
import { Button, Card, ConfirmDelete, Field, H, List, Notice, P, Round, Row, Screen, Segments } from '../ui/kit';
import { Lines } from '../ui/Lines';
import { white } from '../ui/palette';
import { PhotoPicker, usePhoto } from '../ui/Photo';
import { Board, BoardText, Digits } from '../ui/rink';
import { useTheme } from '../ui/theme';

const DAY = 86_400_000;
const parse = (json?: string): string[] => { try { const v: unknown = JSON.parse(json ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } };
type Half = 'left' | 'right';

/** Saves a match from a photo of the score screen, or typed in. Also opens a saved match. */
export default function MatchForm() {
  const router = useRouter();
  const q = useLocalSearchParams<{ edit?: string; opponent?: string; players?: string; then?: 'club' }>();
  const { data, update } = useData();
  const c = useTheme();
  // Read once: after a delete the match is gone, but this screen is still closing.
  const [old] = useState(() => data.results.find((r) => r.id === q.edit));
  const [now] = useState(() => playingNow(data));
  const [name, setName] = useState(old?.opponentName ?? q.opponent ?? now?.name ?? '');
  const [us, setUs] = useState(old?.us ?? 0);
  const [them, setThem] = useState(old?.them ?? 0);
  const [overtime, setOvertime] = useState(old?.overtime ?? false);
  const [playedAt, setPlayedAt] = useState(old?.playedAt ?? Date.now());
  const [note, setNote] = useState(old?.note ?? '');
  const [players, setPlayers] = useState(old?.players ?? (q.players ? parse(q.players) : now?.players ?? []));
  const [lines, setLines] = useState<PlayerLine[]>(old?.lines ?? []);
  const [tag, setTag] = useState('');
  const [typing, setTyping] = useState(!!old);
  // What the photo said, and which half of the screen is our team.
  const [seen, setSeen] = useState<Summary | null>(null);
  const [half, setHalf] = useState<Half | null>(null);

  const ours = [data.me, ...data.teammates].filter((t) => t.trim());
  const photo = usePhoto(async (url, reader, onProgress) => {
    setSeen(null);
    const found = layout(await reader.words(url, onProgress));
    const summary = found && finish(found, await reader.cells(found.cells.map((x) => x.box)));
    if (!summary) return 'No player results found. Open the Player Summary tab, fill the picture with the TV, and hold the phone straight and steady.';
    const side = ourSide(summary, ours);
    setSeen(summary); setHalf(side);
    if (side) fill(summary, side); else { setLines([]); setUs(0); setThem(0); }
    return summary.sure ? 'All the numbers add up. Have a quick look, then save.' : 'Some numbers were hard to read. Compare them with the photo before you save.';
  });

  function fill(summary: Summary, side: Half) {
    const [mine, theirs] = side === 'left' ? [summary.left, summary.right] : [summary.right, summary.left];
    const met = playersMet(data.results);
    // Names we already know win over small reading mistakes.
    const known = (l: Summary['left']['lines'][number], s: PlayerLine['side']): PlayerLine => ({ ...l, side: s, tag: closest(l.tag, s === 'us' ? ours : [...players, ...met]) ?? l.tag });
    const them = theirs.lines.map((l) => known(l, 'them'));
    setUs(mine.score ?? 0); setThem(theirs.score ?? 0);
    setLines([...mine.lines.map((l) => known(l, 'us')), ...them]);
    setName((n) => n.trim() || (likelyClub(them.map((l) => lastClubOf(data.results, l.tag))) ?? ''));
  }
  function choose(side: Half) {
    if (side === half || !seen) return;
    // Switching keeps corrections made so far.
    if (half) { setUs(them); setThem(us); setLines((all) => all.map((l) => ({ ...l, side: l.side === 'us' ? 'them' : 'us' }))); } else fill(seen, side);
    setHalf(side);
  }

  const form = typing || !!seen;
  const ideas = name.trim().length < 2 ? [] : clubsMet(data.results).filter((m) => nameKey(m.name).includes(nameKey(name)) && nameKey(m.name) !== nameKey(name)).slice(0, 3);
  const short = seen && half ? (half === 'left' ? seen.right : seen.left).short : '';
  const twice = !old && data.results.some((r) => sameMatch(r, { us, them, lines }));
  const strangers = lines.filter((l) => l.side === 'us' && l.tag.trim() && !ours.some((t) => nameKey(t) === nameKey(l.tag))).map((l) => l.tag.trim());
  const problem = seen && !half ? 'Choose which team is yours.' : !name.trim() ? 'Add the opponent’s name.' : data.club.trim() && nameKey(name) === nameKey(data.club) ? 'That’s your own club.'
    : us === them ? 'A game can’t end level. Change the score.' : overtime && Math.abs(us - them) !== 1 ? 'An overtime game is decided by one goal.' : null;
  const addPlayer = () => { setPlayers((p) => addTag(p, tag)); setTag(''); };

  function save() {
    const kept = lines.map((l) => ({ ...l, tag: l.tag.trim() })).filter((l) => l.tag);
    const faced = kept.filter((l) => l.side === 'them').map((l) => l.tag);
    const match: SavedResult = {
      id: old?.id ?? newId(), club: old?.club || data.club.trim(), opponentName: name.trim().replace(/\s+/g, ' '), us, them, overtime, playedAt,
      note: note.trim(), players: faced.length ? faced.reduce(addTag, []) : addTag(players, tag), lines: kept, own: old?.own ?? true, shared: old?.shared ?? null,
    };
    update((d) => saveResult(d, match));
    if (server && !old && data.sharing === 'unasked') router.replace('/share');
    else if (q.then === 'club') router.replace({ pathname: '/club/[name]', params: { name: match.opponentName } });
    else router.back();
  }
  // When every number checks out, saving is one tap away. Otherwise the players come first.
  const early = !!seen?.sure && !old;
  const saving = (
    <>
      {twice && <Notice>This match looks already saved. Saving it again would count it twice.</Notice>}
      {problem && (us > 0 || them > 0 || !!old) && <Notice>{problem}</Notice>}
      <Button label={old ? 'Save changes' : 'Save match'} disabled={!!problem} onPress={save} />
    </>
  );
  return (
    <Screen>
      <Stack.Screen options={{ title: old ? 'Match' : 'Save a match' }} />
      {!form && !photo.uri && <P>After the game, open Player Summary on the score screen. One photo saves the score and everyone’s goals, assists and saves.</P>}
      {!lines.length && !seen && <PhotoPicker photo={photo} camera={old ? 'Add player results from a photo' : 'Photograph the score screen'} main={!form} />}
      {(seen || lines.length > 0) && photo.uri && <PhotoPicker photo={photo} camera="" buttons={false} />}
      {!form && photo.progress === null && <Button label="Type it in instead" kind="quiet" onPress={() => { setTyping(true); photo.clear(); }} />}
      {form && <>
        {seen && <>
          <P muted={!!half}>{half ? 'Your team' : 'Which team is yours?'}</P>
          <Segments label="Your team" value={half} onChange={choose} options={[['left', `${seen.left.short || 'Left'} ${seen.left.score ?? ''}`.trim()], ['right', `${seen.right.short || 'Right'} ${seen.right.score ?? ''}`.trim()]]} />
        </>}
        {(!seen || half) && <>
          <Field label="Opponent" value={name} onChangeText={setName} placeholder={short ? `${short} on the score screen` : 'Club name'} maxLength={40} autoCorrect={false} />
          {ideas.length > 0 && <List>{ideas.map((m) => <Row key={m.name} title={m.name} onPress={() => setName(m.name)} />)}</List>}
          <Board>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Goals label="Us" team={old?.club || data.club.trim() || 'Us'} value={us} onChange={setUs} /><Goals label="Them" team={name.trim() || short || 'Them'} value={them} onChange={setThem} />
            </View>
          </Board>
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <P>Decided in overtime</P>
              <Switch accessibilityLabel="Decided in overtime" value={overtime} onValueChange={setOvertime} trackColor={{ true: c.orange, false: c.edge }} ios_backgroundColor={c.edge} thumbColor={white} />
            </View>
            {seen && !overtime && Math.abs(us - them) === 1 && <P muted>The photo doesn’t show this, so turn it on if it went to overtime.</P>}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <P>{`Played: ${day(playedAt)}`}</P>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Round icon="chevron-back" label="Earlier day" onPress={() => setPlayedAt((t) => t - DAY)} />
                <Round icon="chevron-forward" label="Later day" disabled={playedAt + DAY > Date.now() + 60_000} onPress={() => setPlayedAt((t) => Math.min(Date.now(), t + DAY))} />
              </View>
            </View>
          </Card>
          {early && saving}
          {lines.length > 0 && <>
            <Lines title={old?.club || data.club.trim() || 'Us'} side="us" lines={lines} me={data.me} score={us} onChange={setLines} />
            {strangers.length > 0 && (old?.own ?? true) && <Card>
              {data.me.trim() ? <>
                <H flush>New on your side</H>
                <P>{strangers.join(', ')}</P>
                <Button label="Add to my teammates" kind="plain" icon="people-outline" onPress={() => update((d) => ({ ...d, teamAsked: true, teammates: strangers.reduce(addTag, d.teammates) }))} />
              </> : <><H flush>Which one is you?</H><Chips label="I’m" icon="add" items={strangers} onPress={(me) => update((d) => ({ ...d, me }))} /></>}
            </Card>}
            <Lines title={name.trim() || short || 'Them'} side="them" lines={lines} me="" score={them} onChange={setLines} />
          </>}
          {!early && saving}
          <P muted>Optional, and only on this phone:</P>
          <Field label="Note" value={note} onChangeText={setNote} placeholder="What decided it?" multiline />
          {!lines.length && <>
            <Field label="Opposing players" value={tag} onChangeText={setTag} placeholder="Add a gamertag" autoCapitalize="none" autoCorrect={false} returnKeyType="done" onSubmitEditing={addPlayer} submitBehavior="submit" />
            {players.length > 0 && <Chips label="Remove" icon="close" items={players} onPress={(t) => setPlayers((p) => p.filter((x) => x !== t))} />}
          </>}
        </>}
        {seen && <Button label="Use another photo" kind="quiet" onPress={() => { setSeen(null); setHalf(null); setLines(old?.lines ?? []); setUs(old?.us ?? 0); setThem(old?.them ?? 0); photo.clear(); }} />}
      </>}
      {old && <ConfirmDelete label="Delete match" question={`Delete this match? It also leaves your record against them${old.shared ? ', and the shared record' : ''}.`} onConfirm={() => { update((d) => deleteResult(d, old.id)); router.back(); }} />}
    </Screen>
  );
}
function Goals({ label, team, value, onChange }: { label: string; team: string; value: number; onChange: (n: number) => void }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 12 }}>
      <BoardText>{team}</BoardText>
      <View accessible accessibilityLabel={`${label}: ${value} goals`}><Digits value={value} height={76} /></View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Round onBoard icon="remove" label={`${label}, one goal fewer`} disabled={value === 0} onPress={() => onChange(value - 1)} />
        <Round onBoard icon="add" label={`${label}, one goal more`} disabled={value === 99} onPress={() => onChange(value + 1)} />
      </View>
    </View>
  );
}
