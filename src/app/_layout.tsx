import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DataProvider, useData } from '../ui/DataProvider';
import { c } from '../ui/theme';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: c.bg, card: c.bg, text: c.text, border: c.line, primary: c.ice } };

export default function Layout() {
  return (
    <ThemeProvider value={theme}>
      <DataProvider>
        <StatusBar style="light" />
        <Screens />
      </DataProvider>
    </ThemeProvider>
  );
}

function Screens() {
  const { onboarded } = useData().data;
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }}>
      <Stack.Protected guard={!onboarded}>
        <Stack.Screen name="welcome" options={{ headerShown: false, title: 'Welcome' }} />
      </Stack.Protected>
      <Stack.Protected guard={onboarded}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Lobby Scout' }} />
        <Stack.Screen name="report" options={{ title: 'Scouting report' }} />
        <Stack.Screen name="club/[id]" options={{ title: 'Club' }} />
        <Stack.Screen name="player/[tag]" options={{ title: 'Player' }} />
        <Stack.Screen name="match/[club]/[id]" options={{ title: 'Match' }} />
        <Stack.Screen name="compare" options={{ title: 'Compare' }} />
        <Stack.Screen name="result" options={{ title: 'Result', presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}
