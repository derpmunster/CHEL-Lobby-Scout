import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Grade } from '../lib/analysis';
import { stats } from '../data/source';
import { useData } from './DataProvider';
import { c, gradeColor } from './theme';

export function Screen({ title, children, sample = false }: { title?: string; children: ReactNode; sample?: boolean }) {
  const insets = useSafeAreaInsets();
  const { problem } = useData();
  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.body, { paddingTop: title ? insets.top + 20 : 16, paddingBottom: insets.bottom + 32 }]}>
        {title && <Text style={s.title} accessibilityRole="header">{title}</Text>}
        {problem && <Notice tone="bad">{problem}</Notice>}
        {sample && stats.isSample && <Notice>Sample stats. These clubs and players are made up.</Notice>}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'bad' }) {
  const color = tone === 'bad' ? c.red : c.warn;
  return <View style={s.notice}><Ionicons name={tone === 'bad' ? 'alert-circle' : 'information-circle'} size={18} color={color} /><Text style={[s.noticeText, { color }]}>{children}</Text></View>;
}

export const H = ({ children }: { children: ReactNode }) => <Text style={s.h} accessibilityRole="header">{children}</Text>;
export const P = ({ children, muted = false }: { children: ReactNode; muted?: boolean }) => <Text style={[s.p, muted && s.muted]}>{children}</Text>;
export const Card = ({ children }: { children: ReactNode }) => <View style={s.card}>{children}</View>;
export const Loading = () => <ActivityIndicator color={c.ice} style={{ marginVertical: 32 }} accessibilityLabel="Loading" />;

export function Button({ label, onPress, kind = 'main', icon, disabled }: {
  label: string; onPress: () => void; kind?: 'main' | 'plain' | 'danger'; icon?: keyof typeof Ionicons.glyphMap; disabled?: boolean;
}) {
  const color = kind === 'main' ? c.onIce : kind === 'danger' ? c.red : c.ice;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, kind === 'main' && s.buttonMain, pressed && { opacity: 0.7 }, disabled && { opacity: 0.4 }]}>
      {icon && <Ionicons name={icon} size={20} color={color} />}
      <Text style={[s.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );
}

/** A delete button that asks once more in place. */
export function ConfirmDelete({ label, question, onConfirm }: { label: string; question: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button label={label} kind="danger" icon="trash-outline" onPress={() => setAsking(true)} />;
  return <Card><P>{question}</P><Button label="Yes, delete" kind="danger" onPress={onConfirm} /><Button label="Keep it" kind="plain" onPress={() => setAsking(false)} /></Card>;
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={c.muted} {...props} style={[s.input, props.multiline && { minHeight: 88, textAlignVertical: 'top' }]} />
    </View>
  );
}

export function Segments<T extends string>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={s.segments} accessibilityRole="tablist">
      {options.map(([v, label]) => (
        <Pressable key={v} accessibilityRole="tab" accessibilityState={{ selected: v === value }} onPress={() => onChange(v)} style={[s.segment, v === value && { backgroundColor: c.raised }]}>
          <Text style={[s.p, { fontWeight: '600', color: v === value ? c.text : c.muted }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function GradeMark({ grade, large = false }: { grade: Grade; large?: boolean }) {
  return (
    <View accessible accessibilityLabel={grade === '–' ? 'Too few games to grade' : `Grade ${grade}`} style={[s.grade, large && s.gradeLarge, { borderColor: gradeColor[grade] }]}>
      <Text style={{ color: gradeColor[grade], fontWeight: '800', fontSize: large ? 26 : 16 }}>{grade}</Text>
    </View>
  );
}

export function Row({ title, detail, right, onPress, left }: { title: string; detail?: string; right?: ReactNode; left?: ReactNode; onPress?: () => void }) {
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
export const List = ({ children }: { children: ReactNode }) => <View style={s.list}>{children}</View>;

export function Figures({ items }: { items: [label: string, value: string][] }) {
  return (
    <View style={s.figures}>
      {items.map(([label, value]) => (
        <View key={label} style={s.figure} accessible accessibilityLabel={`${label}: ${value}`}>
          <Text style={[s.figureValue, value.length > 7 && { fontSize: 17, lineHeight: 26 }]} numberOfLines={1}>{value}</Text>
          <Text style={[s.small, s.muted]}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

export interface Versus { label: string; a: number; b: number; show: (n: number) => string; lowerIsBetter?: boolean }
/** Two values side by side. The better one is brighter and bold. */
export function VersusTable({ a, b, rows }: { a: string; b: string; rows: Versus[] }) {
  return (
    <Card>
      <View style={s.vs}><Text style={[s.vsSide, s.rowTitle]}>{a}</Text><Text style={s.vsMid} /><Text style={[s.vsSide, s.rowTitle, { textAlign: 'right' }]}>{b}</Text></View>
      {rows.map((r) => {
        const aWins = r.lowerIsBetter ? r.a < r.b : r.a > r.b;
        const bWins = r.lowerIsBetter ? r.b < r.a : r.b > r.a;
        return (
          <View key={r.label} style={s.vs} accessible accessibilityLabel={`${r.label}: ${a} ${r.show(r.a)}, ${b} ${r.show(r.b)}`}>
            <Text style={[s.vsSide, s.num, aWins && s.better]}>{r.show(r.a)}</Text>
            <Text style={[s.vsMid, s.small, s.muted]}>{r.label}</Text>
            <Text style={[s.vsSide, s.num, { textAlign: 'right' }, bWins && s.better]}>{r.show(r.b)}</Text>
          </View>
        );
      })}
    </Card>
  );
}

export function ChanceBar({ chance, a, b, caption }: { chance: number; a: string; b: string; caption: string }) {
  const mine = Math.round(chance * 100);
  return (
    <Card>
      <View style={s.vs}>
        <Text style={[s.vsSide, s.p]}><Text style={s.better}>{mine}%</Text> {a}</Text>
        <Text style={[s.vsSide, s.p, { textAlign: 'right' }]}>{b} <Text style={s.better}>{100 - mine}%</Text></Text>
      </View>
      <View style={s.bar}><View style={{ width: `${mine}%`, backgroundColor: c.ice }} /></View>
      <Text style={[s.small, s.muted]}>{caption}</Text>
    </Card>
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

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  body: { paddingHorizontal: 16, gap: 14, width: '100%', maxWidth: 640, alignSelf: 'center' },
  title: { color: c.text, fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  h: { color: c.text, fontSize: 19, fontWeight: '700', marginTop: 10 },
  p: { color: c.text, fontSize: 16, lineHeight: 23 },
  small: { color: c.text, fontSize: 14, lineHeight: 20 },
  muted: { color: c.muted },
  label: { color: c.muted, fontSize: 14, fontWeight: '600' },
  card: { backgroundColor: c.card, borderRadius: 14, padding: 16, gap: 10 },
  notice: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  noticeText: { flex: 1, fontSize: 14, lineHeight: 20 },
  button: { minHeight: 50, borderRadius: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1, borderColor: c.line },
  buttonMain: { backgroundColor: c.ice, borderColor: c.ice },
  buttonText: { fontSize: 16, fontWeight: '700' },
  input: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 12, color: c.text, fontSize: 16, paddingHorizontal: 14, paddingVertical: 12, minHeight: 48 },
  segments: { flexDirection: 'row', backgroundColor: c.card, borderRadius: 12, padding: 4 },
  segment: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  grade: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  gradeLarge: { width: 68, height: 68, borderRadius: 34, borderWidth: 3 },
  list: { backgroundColor: c.card, borderRadius: 14, overflow: 'hidden' },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
  rowTitle: { color: c.text, fontSize: 16, fontWeight: '600' },
  figures: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: c.card, borderRadius: 14, paddingVertical: 8 },
  figure: { width: '33.33%', padding: 12 },
  figureValue: { color: c.text, fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
  vs: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  vsSide: { flex: 1 },
  vsMid: { flex: 1.1, textAlign: 'center' },
  num: { color: c.muted, fontSize: 16, fontVariant: ['tabular-nums'] },
  better: { color: c.text, fontWeight: '800' },
  bar: { height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: c.line, flexDirection: 'row' },
});
