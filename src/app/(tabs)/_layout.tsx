import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { c } from '../../ui/theme';

const TABS: [string, string, keyof typeof Ionicons.glyphMap][] = [
  ['index', 'Scan', 'scan'], ['search', 'Search', 'search'], ['results', 'Results', 'list'],
  ['rankings', 'Rankings', 'podium'], ['team', 'Team', 'people'],
];
export default function Layout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.ice, tabBarInactiveTintColor: c.muted, tabBarStyle: { backgroundColor: c.bg, borderTopColor: c.line } }}>
      {TABS.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, size }) => <Ionicons name={icon} color={color as string} size={size} /> }} />
      ))}
    </Tabs>
  );
}
