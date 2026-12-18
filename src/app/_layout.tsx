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
        <Stack.Screen name="club/[name]" options={{ title: 'Club' }} />
        <Stack.Screen name="player/[tag]" options={{ title: 'Player' }} />
        <Stack.Screen name="result" options={{ title: 'Match', presentation: 'modal' }} />
        <Stack.Screen name="share" options={{ title: 'Sharing', presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}
