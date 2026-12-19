import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { nameKey } from '../lib/analysis';
import { board, display, white } from './palette';
import { useTheme } from './theme';

/** The broken line across centre ice. Closes every header. */
export function CentreLine() {
  const c = useTheme();
  return (
    <Svg width="100%" height={6}>
      <Rect width="100%" height={6} fill={c.orange} />
      <Line x1={6} x2="100%" y1={3} y2={3} stroke={white} strokeWidth={2} strokeDasharray="10 12" />
    </Svg>
  );
}

/** Header painted like the ice around a face-off circle. `faint` is for headers whose text can reach the markings. */
export function RinkBand({ children, top = 0, faint = false }: { children: ReactNode; top?: number; faint?: boolean }) {
  const c = useTheme();
  const size = faint ? 150 : 210;
  return (
    <View style={{ backgroundColor: c.band, overflow: 'hidden' }}>
      <Svg pointerEvents="none" width={size} height={size} viewBox="0 0 210 210" style={{ position: 'absolute', right: -size * (faint ? 0.34 : 0.2), bottom: -size * (faint ? 0.5 : 0.36) }}>
        <G stroke={white} strokeOpacity={faint ? 0.12 : 0.2} strokeWidth={5} fill="none">
          <Circle cx={105} cy={105} r={78} />
          <Path d="M96 24V6M114 24V6M96 186v18M114 186v18" />
          <Path d="M84 74v18H62M126 74v18h22M84 136v-18H62M126 136v-18h22" strokeWidth={4} />
        </G>
        {!faint && <Circle cx={105} cy={105} r={10} fill={c.orange} />}
      </Svg>
      <View style={{ paddingTop: top, width: '100%', maxWidth: 640, alignSelf: 'center' }}>{children}</View>
      <CentreLine />
    </View>
  );
}

// Seven segments, in the order top, top right, bottom right, bottom, bottom left, top left, middle.
const DIGITS = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];
const across = (y: number) => `4,${y} 6.3,${y - 2.3} 13.7,${y - 2.3} 16,${y} 13.7,${y + 2.3} 6.3,${y + 2.3}`;
const down = (x: number, y: number) => `${x},${y} ${x + 2.3},${y + 2.3} ${x + 2.3},${y + 10.7} ${x},${y + 13} ${x - 2.3},${y + 10.7} ${x - 2.3},${y + 2.3}`;
const SEGMENTS = [across(3), down(17, 4), down(17, 19), across(33), down(3, 19), down(3, 4), across(18)];

/** A number on the scoreboard. The parent carries the label for screen readers. */
export function Digits({ value, height, places = 2 }: { value: number; height: number; places?: number }) {
  const text = String(value).padStart(places, ' ');
  return (
    <View style={{ flexDirection: 'row', gap: height * 0.06 }} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[...text].map((ch, i) => (
        <Svg key={i} width={height * 0.58} height={height} viewBox="-1 0 23 36">
          <G transform="translate(3 0) skewX(-5)">
            {SEGMENTS.map((points, s) => <Polygon key={s} points={points} fill={ch !== ' ' && DIGITS[Number(ch)][s] === '1' ? board.lit : board.unlit} />)}
          </G>
        </Svg>
      ))}
    </View>
  );
}

export const Board = ({ children }: { children: ReactNode }) => (
  <View style={{ backgroundColor: board.bg, borderColor: board.edge, borderWidth: 2, borderRadius: 14, padding: 16, gap: 12 }}>{children}</View>
);
export const BoardText = ({ children, small = false }: { children: ReactNode; small?: boolean }) => (
  <Text numberOfLines={small ? undefined : 1} style={{ color: board.text, textAlign: 'center', ...(small ? { fontSize: 14, lineHeight: 20 } : { fontFamily: display, fontSize: 18 }) }}>{children}</Text>
);

export function RecordBoard({ wins, losses, otLosses, detail }: { wins: number; losses: number; otLosses: number; detail: string }) {
  return (
    <Board>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }} accessible accessibilityLabel={`${wins} won, ${losses} lost, ${otLosses} lost in overtime`}>
        {([['Won', wins], ['Lost', losses], ['Lost in OT', otLosses]] as const).map(([label, n]) => (
          <View key={label} style={{ alignItems: 'center', gap: 8 }}><Digits value={n} height={46} /><BoardText>{label}</BoardText></View>
        ))}
      </View>
      <BoardText small>{detail}</BoardText>
    </Board>
  );
}

const initials = (name: string) => {
  const words = name.trim().split(/[\s_-]+/).filter(Boolean);
  const letters = words.length > 1 ? words.slice(0, 3).map((w) => [...w][0]) : [...(words[0] ?? '?')].slice(0, 2);
  return letters.join('').toUpperCase();
};
/** A club's badge, made from its initials. Orange for the user's own club. */
export function Crest({ name, size = 42, own = false }: { name: string; size?: number; own?: boolean }) {
  const c = useTheme();
  const text = initials(name);
  return (
    <View style={{ width: size, height: size * 1.12, alignItems: 'center', justifyContent: 'center' }} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 50 56" style={StyleSheet.absoluteFill}>
        <Path d="M25 2l21 6v21c0 13-9 20-21 25C13 49 4 42 4 29V8z" fill={own ? c.orange : c.fill} stroke={own ? white : c.dark ? c.edge : c.band} strokeWidth={2.5} strokeLinejoin="round" />
      </Svg>
      <Text allowFontScaling={false} style={{ fontFamily: display, color: own ? c.onOrange : white, fontSize: size * (text.length > 2 ? 0.38 : 0.46), marginTop: -size * 0.08 }}>{text}</Text>
    </View>
  );
}

/** Filled puck for a win, empty for a loss. The letter says it too, so colour is never the only clue. */
export function Puck({ us, them, overtime }: { us: number; them: number; overtime: boolean }) {
  const c = useTheme();
  const won = us > them;
  return (
    <View accessible accessibilityLabel={`${won ? 'Won' : 'Lost'}${overtime ? ' in overtime' : ''}`}
      style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 2, alignItems: 'center', justifyContent: 'center', borderColor: won ? c.fill : c.edge, backgroundColor: won ? c.fill : 'transparent' }}>
      <Text allowFontScaling={false} style={{ fontFamily: display, color: won ? white : c.text, fontSize: 17, lineHeight: overtime ? 17 : 21 }}>{won ? 'W' : 'L'}</Text>
      {overtime && <Text allowFontScaling={false} style={{ color: won ? white : c.text, fontSize: 9, lineHeight: 10, fontWeight: '700' }}>OT</Text>}
    </View>
  );
}

/** The user's team jersey: their club's crest on the chest, their name above it. */
export function Jersey({ club, name }: { club: string; name: string }) {
  const c = useTheme();
  const tag = name.trim() || 'Your gamertag';
  return (
    <View style={{ alignItems: 'center', gap: 6 }} accessible accessibilityLabel={`Jersey for ${tag}${club.trim() ? `, ${club.trim()}` : ''}`}>
      <Text numberOfLines={1} style={{ color: white, fontFamily: display, fontSize: tag.length > 12 ? 24 : 30, opacity: name.trim() ? 1 : 0.7 }}>{tag}</Text>
      <View style={{ width: 190, height: 160, alignItems: 'center' }}>
        <Svg width={190} height={160} viewBox="0 0 190 160" style={StyleSheet.absoluteFill}>
          <Path d="M68 8L40 16 6 92l34 14 12-26v72h86V80l12 26 34-14-34-76-28-8c-6 10-48 10-54 0z" fill={c.fill} stroke={white} strokeWidth={3} strokeLinejoin="round" />
          <G fill={c.orange}><Path d="M53.500 124h83v11h-83zM15 75l33 14-4 9-33-14zM175 75l-33 14 4 9 33-14z" /></G>
          <G fill={white}><Path d="M53.500 119h83v5h-83zM53.500 135h83v5h-83zM17 70.500l33 14-2 4.500-33-14zM173 70.500l-33 14 2 4.500 33-14z" /></G>
          <Path d="M68 8c6 10 48 10 54 0l-6-1.500c-8 6-34 6-42 0z" fill={c.orange} stroke={white} strokeWidth={2} />
        </Svg>
        <View style={{ marginTop: 44 }}><Crest name={club || '?'} size={58} own /></View>
      </View>
    </View>
  );
}

export const sameClub = (a: string, b: string) => !!a.trim() && nameKey(a) === nameKey(b);
