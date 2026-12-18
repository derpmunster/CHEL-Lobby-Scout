import { useLocalSearchParams, useRouter } from 'expo-router';
import { Share } from 'react-native';
import { stats } from '../data/source';
import { clubGrade, gamePlan, headToHead, playerGrade, recordText, winEstimate } from '../lib/analysis';
import type { Club, Player } from '../lib/types';
import { useData } from '../ui/DataProvider';
import { noteKey, pct } from '../ui/format';
import { useLookup } from '../ui/hooks';
import { Button, Card, ChanceBar, H, List, Loading, NoteEditor, Notice, P, Row, Screen } from '../ui/kit';
import { ClubRow, HeadToHeadSection, MatchRow, PlayerRow } from '../ui/parts';

export default function Report() {
  const router = useRouter();
  const { scan: scanId } = useLocalSearchParams<{ scan: string }>();
  const { data } = useData();
  const scan = data.scans.find((x) => x.id === scanId);
  const look = useLookup(`${scanId}:${data.myClub.id}`, async () => {
    const id = scan?.clubId && !scan.clubId.startsWith('name:') ? scan.clubId : null;
    const [club, mine, players] = await Promise.all([
      id ? stats.getClub(id) : null, data.myClub.id ? stats.getClub(data.myClub.id) : null,
      Promise.all((scan?.tags ?? []).map(async (tag) => ({ tag, player: await stats.getPlayer(tag) }))),
    ]);
    return { club, mine, players } as { club: Club | null; mine: Club | null; players: { tag: string; player: Player | null }[] };
  });
  if (!scan) return <Screen><P>This lobby is no longer saved. Scan it again.</P></Screen>;
  if (look.failed) return <Screen><Notice tone="bad">Stats could not be loaded. Go back and try again.</Notice></Screen>;
  if (!look.value) return <Screen><Loading /></Screen>;

  const { club, mine, players } = look.value;
  const opponent = club ?? (scan.clubId ? { id: null, name: scan.clubId.replace(/^name:/, '') } : null);
  const known = players.flatMap((p) => (p.player ? [p.player] : []));
  const unknown = players.filter((p) => !p.player);
  const regulars = known.filter((p) => club && p.clubId === club.id);
  const fillIns = known.filter((p) => !club || p.clubId !== club.id);
  const tips = gamePlan(club, known);

  const share = () => {
    const lines = [`Scouting: ${opponent?.name ?? 'Mixed lobby'}${club ? ` (${clubGrade(club)})` : ''}`];
    if (stats.isSample) lines.push('Sample stats, not real players');
    if (opponent) { const h = headToHead(data.results, opponent); lines.push(h.games.length ? `Us against them: ${recordText(h)}` : 'No saved games against them'); }
    if (club && mine) lines.push(`Our win chance: ${pct(winEstimate(mine, club))}`);
    lines.push(...known.map((p) => `${playerGrade(p)} ${p.gamertag} (${p.position})`), ...tips.map((t) => `• ${t}`));
    Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  return (
    <Screen sample>
      {club ? <List><ClubRow club={club} /></List> : opponent ? <Card><H>{opponent.name}</H><P muted>No stats for this club. Your own results and notes still work.</P></Card>
        : <P muted>No club stands out in this lobby, so here are the players.</P>}
      {club && mine && mine.id !== club.id && <ChanceBar chance={winEstimate(mine, club)} a={mine.name} b={club.name} caption="Rough estimate from season record and goal difference. It doesn’t know who is playing tonight." />}
      {club && !mine && <><P muted>Choose your club to see a win estimate.</P><Button label="Choose your club" kind="plain" onPress={() => router.push('/team')} /></>}
      {opponent && <HeadToHeadSection club={opponent} />}
      {tips.length > 0 && <><H>How to play them</H><Card>{tips.map((t) => <P key={t}>{t}</P>)}</Card></>}
      {regulars.length > 0 && <><H>Club players</H><List>{regulars.map((p) => <PlayerRow key={p.gamertag} player={p} />)}</List></>}
      {fillIns.length > 0 && <><H>{club ? 'From matchmaking' : 'Players'}</H><List>{fillIns.map((p) => <PlayerRow key={p.gamertag} player={p} />)}</List></>}
      {unknown.length > 0 && <><H>No stats found</H><List>{unknown.map(({ tag }) => <Row key={tag} title={tag} detail={data.notes[`player:${tag.toLowerCase()}`] ?? 'Tap to add a note'} onPress={() => router.push({ pathname: '/player/[tag]', params: { tag } })} />)}</List></>}
      {club && <><H>Their last five</H><List>{club.recentMatches.map((m) => <MatchRow key={m.id} match={m} clubId={club.id} />)}</List></>}
      {opponent && <NoteEditor key={noteKey(opponent)} storeKey={noteKey(opponent)} placeholder="What works against them?" />}
      <Button label="Share with your team" icon="share-outline" kind="plain" onPress={share} />
    </Screen>
  );
}
