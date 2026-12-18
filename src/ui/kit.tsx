import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useData } from './DataProvider';
import { c } from './theme';

export function Screen({ title, children }: { title?: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { problem } = useData();
  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.body, { paddingTop: title ? insets.top + 20 : 16, paddingBottom: insets.bottom + 32 }]}>
        {title && <Text style={s.title} accessibilityRole="header">{title}</Text>}
        {problem && <Notice tone="bad">{problem}</Notice>}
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
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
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
  list: { backgroundColor: c.card, borderRadius: 14, overflow: 'hidden' },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
  rowTitle: { color: c.text, fontSize: 16, fontWeight: '600' },
  figures: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: c.card, borderRadius: 14, paddingVertical: 8 },
  figure: { width: '33.33%', padding: 12 },
  figureValue: { color: c.text, fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
