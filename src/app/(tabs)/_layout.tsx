import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router';
import { useTheme } from '../../ui/theme';

const TABS: [string, string, keyof typeof MaterialCommunityIcons.glyphMap][] = [
  ['index', 'Scout', 'hockey-sticks'], ['clubs', 'Clubs', 'shield-half-full'], ['results', 'Matches', 'scoreboard-outline'], ['team', 'Team', 'tshirt-crew-outline'],
];
export default function Layout() {
  const c = useTheme();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.accent, tabBarInactiveTintColor: c.muted, tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line } }}>
      {TABS.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name={icon} color={color as string} size={size} /> }} />
      ))}
    </Tabs>
  );
}
