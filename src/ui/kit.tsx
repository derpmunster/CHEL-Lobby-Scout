import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useData } from './DataProvider';
import { board, dark, display, light, type Palette, white } from './palette';
import { CentreLine, RinkBand } from './rink';
import { useTheme } from './theme';

/** `title` paints the rink header with a title, and `extra` goes under it. `hero` does the same for screens that already have a navigation bar. */
export function Screen({ title, extra, hero, children }: { title?: string; extra?: ReactNode; hero?: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { problem } = useData();
  const { c, s } = useKit();
  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        {/* Keeps the header colour when the page is pulled down past its top. */}
        <View style={{ position: 'absolute', left: 0, right: 0, top: -800, height: 800, backgroundColor: c.band }} />
        {title ? <RinkBand top={insets.top + 18}><Text style={s.title} accessibilityRole="header">{title}</Text>{extra && <View style={s.hero}>{extra}</View>}</RinkBand>
          : hero ? <RinkBand faint><View style={s.hero}>{hero}</View></RinkBand> : <CentreLine />}
        <View style={s.body}>
          {problem && <Notice tone="bad">{problem}</Notice>}
          {children}
        </View>
      </ScrollView>
      {/* The clock and battery are white, so they need the header colour behind them after scrolling. */}
      {title && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top, backgroundColor: c.band }} />}
    </KeyboardAvoidingView>
  );
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'bad' }) {
  const { c, s } = useKit();
  const color = tone === 'bad' ? c.danger : c.notice;
  return <View style={s.notice}><Ionicons name={tone === 'bad' ? 'alert-circle' : 'information-circle'} size={18} color={color} /><Text style={[s.noticeText, { color }]}>{children}</Text></View>;
}

/** Section heading. `flush` drops the space above, for use at the top of a card. */
export function H({ children, flush = false }: { children: ReactNode; flush?: boolean }) {
  const { s } = useKit();
  return <Text style={[s.h, flush && { marginTop: 0 }]} accessibilityRole="header">{children}</Text>;
}
export function P({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { s } = useKit();
  return <Text style={[s.p, muted && s.muted]}>{children}</Text>;
}
export function Card({ children }: { children: ReactNode }) {
  const { s } = useKit();
  return <View style={s.card}>{children}</View>;
}
export function Loading() {
  return <ActivityIndicator color={useTheme().accent} style={{ marginVertical: 32 }} accessibilityLabel="Loading" />;
}

/** `onBoard` is for buttons on the scoreboard, which is dark in both modes. */
export function Button({ label, onPress, kind = 'main', icon, disabled, onBoard = false }: {
  label: string; onPress: () => void; kind?: 'main' | 'plain' | 'quiet' | 'danger'; icon?: keyof typeof Ionicons.glyphMap; disabled?: boolean; onBoard?: boolean;
}) {
  const kit = useKit();
  const { c, s } = onBoard ? { c: dark, s: sheets.dark } : kit;
  const color = kind === 'main' ? c.onOrange : kind === 'danger' ? c.danger : kind === 'quiet' ? c.muted : c.accent;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, kind === 'main' && s.buttonMain, kind === 'quiet' && s.buttonQuiet, pressed && { opacity: 0.7 }, disabled && { opacity: 0.4 }]}>
      {icon && <Ionicons name={icon} size={20} color={color} />}
      <Text style={[s.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );
}

/** Round buttons for adding and taking away, and for stepping through days. `onBoard` is for the scoreboard. */
export function Round({ icon, label, onPress, disabled, onBoard = false }: { icon: 'add' | 'remove' | 'chevron-back' | 'chevron-forward'; label: string; onPress: () => void; disabled?: boolean; onBoard?: boolean }) {
  const { c } = useKit();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({ width: 50, height: 50, borderRadius: 25, backgroundColor: onBoard ? board.button : c.raised, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : pressed ? 0.7 : 1 })}>
      <Ionicons name={icon} size={26} color={onBoard ? white : c.text} />
    </Pressable>
  );
}

/** A delete button that asks once more in place. */
export function ConfirmDelete({ label, question, onConfirm }: { label: string; question: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button label={label} kind="danger" icon="trash-outline" onPress={() => setAsking(true)} />;
  return <Card><P>{question}</P><Button label="Yes, delete" kind="danger" onPress={onConfirm} /><Button label="Keep it" kind="plain" onPress={() => setAsking(false)} /></Card>;
}

export function Field({ label, ...props }: ComponentProps<typeof TextInput> & { label: string }) {
  const { c, s } = useKit();
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={c.muted} keyboardAppearance={c.dark ? 'dark' : 'light'} selectionColor={c.accent} {...props} style={[s.input, props.multiline && { minHeight: 88, textAlignVertical: 'top' }]} />
    </View>
  );
}

export function Row({ title, detail, right, onPress, left }: { title: string; detail?: string; right?: ReactNode; left?: ReactNode; onPress?: () => void }) {
  const { c, s } = useKit();
  const inner = (
    <>
      {left}
      <View style={{ flex: 1 }}>
        <Text style={s.rowTitle} numberOfLines={1}>{title}</Text>
        {detail ? <Text style={[s.small, s.muted]}>{detail}</Text> : null}
      </View>
      {right}
      {onPress && <Ionicons name="chevron-forward" size={18} color={c.muted} />}
    </>
  );
  return onPress
    ? <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: c.raised }]}>{inner}</Pressable>
    : <View style={s.row}>{inner}</View>;
}
export function List({ children }: { children: ReactNode }) {
  const { s } = useKit();
  return <View style={s.list}>{children}</View>;
}

export function Figures({ items }: { items: [label: string, value: string][] }) {
  const { s } = useKit();
  return (
    <View style={s.figures}>
      {items.map(([label, value]) => (
        <View key={label} style={s.figure} accessible accessibilityLabel={`${label}: ${value}`}>
          <Text style={[s.figureValue, value.length > 7 && { fontSize: 21 }]} numberOfLines={1}>{value}</Text>
          <Text style={[s.small, s.muted]}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

export function NoteEditor({ storeKey, placeholder }: { storeKey: string; placeholder: string }) {
  const { data, update } = useData();
  return (
    <Field label="Your notes" multiline value={data.notes[storeKey] ?? ''} placeholder={placeholder}
      onChangeText={(text) => update((d) => {
        const notes = { ...d.notes };
        if (text) notes[storeKey] = text; else delete notes[storeKey];
        return { ...d, notes };
      })} />
  );
}

export function Segments<T extends string>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T | null; onChange: (v: T) => void }) {
  const { c, s } = useKit();
  return (
    <View style={s.segments} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map(([v, text]) => (
        <Pressable key={v} accessibilityRole="radio" accessibilityLabel={text} aria-checked={v === value} onPress={() => onChange(v)} style={[s.segment, v === value && { backgroundColor: c.fill }]}>
          <Text style={[s.p, { fontWeight: '600', color: v === value ? white : c.muted }]}>{text}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = (c: Palette) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  body: { padding: 16, paddingTop: 18, gap: 14, width: '100%', maxWidth: 640, alignSelf: 'center' },
  title: { color: white, fontFamily: display, fontSize: 38, lineHeight: 44, paddingHorizontal: 16, paddingBottom: 16 },
  hero: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 18 },
  h: { color: c.text, fontFamily: display, fontSize: 23, lineHeight: 28, marginTop: 10 },
  p: { color: c.text, fontSize: 16, lineHeight: 23 },
  small: { color: c.text, fontSize: 14, lineHeight: 20 },
  muted: { color: c.muted },
  label: { color: c.muted, fontSize: 14, fontWeight: '600' },
  card: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 14, padding: 16, gap: 10 },
  notice: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  noticeText: { flex: 1, fontSize: 14, lineHeight: 20 },
  button: { minHeight: 50, borderRadius: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1.5, borderColor: c.edge },
  buttonMain: { backgroundColor: c.orange, borderColor: c.orange },
  buttonQuiet: { borderColor: 'transparent', minHeight: 44 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  input: { backgroundColor: c.card, borderColor: c.edge, borderWidth: 1, borderRadius: 12, color: c.text, fontSize: 16, paddingHorizontal: 14, paddingVertical: 12, minHeight: 48 },
  list: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
  rowTitle: { color: c.text, fontSize: 16, fontWeight: '600' },
  segments: { flexDirection: 'row', backgroundColor: c.card, borderColor: c.edge, borderWidth: 1, borderRadius: 12, padding: 4 },
  segment: { flex: 1, minHeight: 42, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  figures: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 14, paddingVertical: 8 },
  figure: { width: '33.33%', padding: 12 },
  figureValue: { color: c.text, fontFamily: display, fontSize: 27, lineHeight: 32 },
});
const sheets = { light: styles(light), dark: styles(dark) };
function useKit() {
  const c = useTheme();
  return { c, s: c.dark ? sheets.dark : sheets.light };
}
