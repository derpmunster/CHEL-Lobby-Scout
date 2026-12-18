import type { Club, Match, MatchLine, MatchSide, Player, Position } from '../lib/types';
import type { StatsSource } from './source';

/** Made-up clubs and players. Deterministic, so the app looks the same on every launch. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CLUBS: [name: string, skill: number, division: number][] = [
  ['Pulkka Mafia', 0.62, 3], ['Neutral Zone Naps', 0.71, 2], ['Bardownski Bros', 0.48, 5],
  ['Kaukalo Kings', 0.8, 1], ['Saucer Pass Society', 0.55, 4], ['Five Hole Finders', 0.39, 7],
  ['Icing Sugar', 0.44, 6], ['Dump and Chase HC', 0.66, 3], ['Polar Penalty Kill', 0.52, 5],
  ['Backcheck Optional', 0.33, 8],
];
const TAGS = [
  'SnipeLahti88', 'xToeDragon', 'Kiekko_Kalle', 'BladeRunnerJ', 'GlovesideGus', 'PokeCheckPia',
  'TapeToTape17', 'Mikko_Mailaton', 'SlapshotSami', 'IceColdVeera', 'DangleDaan', 'HipCheckHanna',
  'BarnBurner_92', 'RistikkoRane', 'OneTimerOtso', 'CrossbarCal', 'ZambonIvan', 'PadStackPete',
  'LumiLauri', 'WristerWill', 'Puck_Norris0', 'BenchBossBea', 'SaunaSniper', 'GapControlGil',
  'HatTrickHeta', 'DrawKingDex', 'ButterflyBo', 'StretchPassSu', 'BluelineBen', 'RinkRatRasmus',
  'ForecheckFin', 'TopShelfTea', 'Rebound_Ray', 'ScreenedSal', 'TyhjaMaali', 'CycleLowCy',
  'BreakoutBree', 'ShinpadShea', 'Kulmuri_K', 'PointShotPaz', 'SpinoramaSix', 'DekeDuchess',
  'Jaahy_Jore', 'LongChange_L', 'PinchingPat', 'VarvuKapteeni', 'SlotMachineSid', 'GoalLineGus',
  'PowerplayPip', 'MaskedMaisa', 'QuietEyeQuin', 'LeftPadLeo', 'DropInDrew', 'SoloQueueSue',
  'RandomRW_77', 'FillInFrans', 'LoneWolfLumi', 'NoMicNiko',
];
const FREE_AGENTS = 6;
const LINEUP: Position[] = ['C', 'LW', 'RW', 'LD', 'G'];
const DAY = 86_400_000;

const r = rng(2027);
const between = (a: number, b: number) => a + r() * (b - a);
const int = (a: number, b: number) => Math.round(between(a, b));

function makePlayer(gamertag: string, clubId: string | null, position: Position, skill: number): Player {
  const games = int(40, 420);
  const s = Math.min(1, Math.max(0, skill + between(-0.25, 0.25)));
  if (position === 'G') {
    return {
      gamertag, clubId, position, gamesByPosition: { G: games, RD: int(3, 25) }, skater: null,
      goalie: { games, savePct: 0.66 + s * 0.18, gaa: 4.6 - s * 2.6, shutouts: Math.round(games * s * 0.08) },
    };
  }
  const d = position === 'LD' || position === 'RD';
  const shots = Math.round(games * between(2, 5) * (d ? 0.5 : 1));
  const other: Position = d ? 'RD' : position === 'C' ? 'LW' : 'C';
  const side = Math.round(games * between(0.03, 0.3));
  return {
    gamertag, clubId, position, goalie: null,
    gamesByPosition: { [position]: games - side, [other]: side },
    skater: {
      games, shots,
      goals: Math.round(shots * (0.14 + s * 0.2)),
      assists: Math.round(games * (0.5 + s * 1.4) * (d ? 1.1 : 1)),
      plusMinus: Math.round(games * (s * 2.4 - 1)),
      hits: Math.round(games * between(1, 6)),
      takeaways: Math.round(games * between(2, 6)),
      giveaways: Math.round(games * between(3, 8) * (1.2 - s * 0.5)),
      passPct: 0.62 + s * 0.22,
    },
  };
}

const players = new Map<string, Player>();
const clubs = new Map<string, Club>();

CLUBS.forEach(([name, skill, division], i) => {
  const id = `s${i + 1}`;
  const memberTags = LINEUP.map((pos, j) => {
    const tag = TAGS[i * LINEUP.length + j];
    players.set(tag.toLowerCase(), makePlayer(tag, id, pos, skill));
    return tag;
  });
  const games = int(80, 480);
  const wins = Math.round(games * skill);
  const otLosses = Math.round(games * 0.06);
  clubs.set(id, {
    id, name, division, wins, otLosses, losses: games - wins - otLosses,
    goalsFor: Math.round(games * (2.2 + skill * 2.4)),
    goalsAgainst: Math.round(games * (4.6 - skill * 2.6)),
    memberTags, recentMatches: [],
  });
});
TAGS.slice(CLUBS.length * LINEUP.length).forEach((tag, i) => {
  players.set(tag.toLowerCase(), makePlayer(tag, null, (['C', 'RW', 'LD', 'G', 'LW', 'RD'] as Position[])[i % FREE_AGENTS], between(0.25, 0.75)));
});

function side(club: Club, goals: number, shots: number, shotsAgainst: number, against: number): MatchSide {
  const lines: MatchLine[] = club.memberTags.map((gamertag) => {
    const position = players.get(gamertag.toLowerCase())!.position;
    return position === 'G'
      ? { gamertag, position, goals: 0, assists: 0, shots: 0, hits: 0, shotsAgainst, saves: shotsAgainst - against }
      : { gamertag, position, goals: 0, assists: 0, shots: 0, hits: int(0, 7) };
  });
  const skaters = lines.filter((l) => l.position !== 'G');
  for (let g = 0; g < goals; g++) {
    const scorer = skaters[int(0, skaters.length - 1)];
    const helper = skaters[int(0, skaters.length - 1)];
    scorer.goals++; scorer.shots++;
    if (helper !== scorer) helper.assists++;
  }
  for (let s = 0; s < shots - goals; s++) skaters[int(0, skaters.length - 1)].shots++;
  const ppChances = int(0, 4);
  return {
    clubId: club.id, name: club.name, goals, shots, players: lines,
    hits: skaters.reduce((n, l) => n + l.hits, 0), attackSeconds: int(180, 520),
    passPct: between(0.62, 0.86), ppChances, ppGoals: Math.min(goals, ppChances, int(0, 1)),
  };
}

const list = [...clubs.values()];
const newest = Date.now() - 3 * 3_600_000;
list.forEach((club, i) => {
  for (let n = 0; n < 5; n++) {
    const opp = list[(i + 1 + int(0, list.length - 2)) % list.length];
    const p = club.wins / (club.wins + club.losses + club.otLosses);
    const q = opp.wins / (opp.wins + opp.losses + opp.otLosses);
    const won = r() < p / (p + q);
    const low = int(0, 4);
    const high = low + int(1, 3);
    const [gf, ga] = won ? [high, low] : [low, high];
    const sf = gf + int(5, 18);
    const sa = ga + int(5, 18);
    const match: Match = {
      id: `${club.id}-${n}`, endedAt: newest - n * between(0.2, 1.4) * DAY - i * 600_000,
      overtime: high - low === 1 && r() < 0.35,
      us: side(club, gf, sf, sa, ga), them: side(opp, ga, sa, sf, gf),
    };
    club.recentMatches.push(match);
  }
  club.recentMatches.sort((a, b) => b.endedAt - a.endedAt);
});

const hit = (text: string, q: string) => text.toLowerCase().includes(q.trim().toLowerCase());

export const sampleSource: StatsSource = {
  isSample: true,
  getClub: async (id) => clubs.get(id) ?? null,
  getPlayer: async (tag) => players.get(tag.toLowerCase()) ?? null,
  searchClubs: async (q) => list.filter((c) => hit(c.name, q)),
  searchPlayers: async (q) => [...players.values()].filter((p) => hit(p.gamertag, q)),
};
