import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from './theme';

export function Chips({ items, onPress, icon, label }: { items: string[]; onPress: (t: string) => void; icon: 'add' | 'close'; label: string }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((t) => (
        <Pressable key={t} accessibilityRole="button" accessibilityLabel={`${label} ${t}`} onPress={() => onPress(t)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: icon === 'close' ? c.raised : 'transparent', borderWidth: 1, borderColor: c.edge }}>
          <Text style={{ color: c.text, fontSize: 16 }}>{t}</Text><Ionicons name={icon} size={16} color={c.muted} />
        </Pressable>
      ))}
    </View>
  );
}
