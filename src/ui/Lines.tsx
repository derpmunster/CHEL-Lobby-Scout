import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { nameKey } from '../lib/analysis';
import type { PlayerLine } from '../lib/types';
import { Button, Field, H, List, P, Round, Segments } from './kit';
import { display } from './palette';
import { useTheme } from './theme';

export const percent = (n: number) => `${(n * 100).toFixed(1)}%`;
const blank = (side: PlayerLine['side']): PlayerLine => ({ tag: '', side, position: '', goals: 0, assists: 0, saves: null, savePct: null });

/** One team's players from the score screen. Tap a player to correct what was read. */
export function Lines({ title, side, lines, me, score, onChange }: { title: string; side: PlayerLine['side']; lines: PlayerLine[]; me: string; score: number; onChange: (lines: PlayerLine[]) => void }) {
  const [open, setOpen] = useState<PlayerLine | null>(null);
  const mine = lines.filter((l) => l.side === side);
  const goals = mine.reduce((n, l) => n + l.goals, 0);
  const change = (line: PlayerLine, to: PlayerLine | null) => {
    onChange(to ? lines.map((l) => (l === line ? to : l)) : lines.filter((l) => l !== line));
    setOpen(to);
  };
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingRight: 14 }}>
        <View style={{ flex: 1 }}><H>{title}</H></View><Cell head>G</Cell><Cell head>A</Cell>
      </View>
      <List>
        {mine.map((l, i) => (
          <View key={i}>
            <LineRow line={l} you={!!me.trim() && nameKey(l.tag) === nameKey(me)} open={l === open} onPress={() => setOpen(l === open ? null : l)} />
            {l === open && <Editor line={l} onChange={(to) => change(l, to)} onClose={() => setOpen(null)} />}
          </View>
        ))}
      </List>
      {goals !== score && <P muted>{`These goals add up to ${goals}, but the score says ${score}. Tap a player to correct them.`}</P>}
      <Button label="Add a player" kind="quiet" icon="add" onPress={() => { const l = blank(side); onChange([...lines, l]); setOpen(l); }} />
    </>
  );
}

function Cell({ children, head = false }: { children: string; head?: boolean }) {
  const c = useTheme();
  return <Text style={{ width: 34, textAlign: 'center', color: head ? c.muted : c.text, fontFamily: display, fontSize: head ? 17 : 23 }}>{children}</Text>;
}

function LineRow({ line, you, open, onPress }: { line: PlayerLine; you: boolean; open: boolean; onPress: () => void }) {
  const c = useTheme();
  const inGoal = line.position === 'G';
  const numbers = inGoal ? `${line.saves ?? '?'} saves${line.savePct === null ? '' : `, ${percent(line.savePct)}`}` : `${line.goals} goals, ${line.assists} assists`;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${line.tag || 'New player'}${you ? ', you' : ''}, ${numbers}`} accessibilityHint="Edits this player" aria-expanded={open} onPress={onPress}
      style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: c.line, marginTop: -1, backgroundColor: pressed || open ? c.raised : 'transparent' })}>
      <Text style={{ width: 38, color: c.muted, fontSize: 14, fontWeight: '600' }}>{line.position || '–'}</Text>
      <Text numberOfLines={1} style={{ flex: 1, color: you ? c.accent : c.text, fontSize: 16, fontWeight: you ? '700' : '500' }}>{line.tag || 'New player'}</Text>
      {inGoal ? <Text style={{ color: c.text, fontSize: 15 }}>{numbers}</Text> : <><Cell>{String(line.goals)}</Cell><Cell>{String(line.assists)}</Cell></>}
    </Pressable>
  );
}

function Editor({ line, onChange, onClose }: { line: PlayerLine; onChange: (to: PlayerLine | null) => void; onClose: () => void }) {
  const inGoal = line.position === 'G';
  return (
    <View style={{ padding: 14, gap: 12 }}>
      <Field label="Gamertag" value={line.tag} onChangeText={(tag) => onChange({ ...line, tag })} autoCapitalize="none" autoCorrect={false} maxLength={20} placeholder="Name in the game" />
      <Segments label="Position" value={line.position} onChange={(position) => onChange({ ...line, position, ...(position === 'G' ? { goals: 0, assists: 0, saves: line.saves ?? 0 } : { saves: null, savePct: null }) })}
        options={[['C', 'C'], ['LW', 'LW'], ['RW', 'RW'], ['LD', 'LD'], ['RD', 'RD'], ['G', 'G']]} />
      {/* The percentage was worked out from the old number, so a corrected one drops it. */}
      {inGoal ? <Stepper label="Saves" value={line.saves ?? 0} onChange={(saves) => onChange({ ...line, saves, savePct: null })} />
        : <><Stepper label="Goals" value={line.goals} onChange={(goals) => onChange({ ...line, goals })} /><Stepper label="Assists" value={line.assists} onChange={(assists) => onChange({ ...line, assists })} /></>}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button label="Remove" kind="danger" onPress={() => onChange(null)} /></View>
        <View style={{ flex: 1 }}><Button label="Done" kind="plain" onPress={onClose} /></View>
      </View>
    </View>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}><P>{label}</P></View>
      <Round icon="remove" label={`${label}, one fewer`} disabled={value === 0} onPress={() => onChange(value - 1)} />
      <Text accessibilityLabel={`${label}: ${value}`} style={{ width: 40, textAlign: 'center', color: c.text, fontFamily: display, fontSize: 27 }}>{value}</Text>
      <Round icon="add" label={`${label}, one more`} disabled={value === 99} onPress={() => onChange(value + 1)} />
    </View>
  );
}
