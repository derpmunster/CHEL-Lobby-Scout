import { BigShoulders_800ExtraBold } from '@expo-google-fonts/big-shoulders/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { DataProvider } from '../ui/DataProvider';
import { FirstLaunch } from '../ui/FirstLaunch';
import { display, white } from '../ui/palette';
import { ReaderProvider } from '../ui/Reader';
import { SharingProvider } from '../ui/Sharing';
import { useTheme } from '../ui/theme';

export default function Layout() {
  const [loaded, failed] = useFonts({ BigShoulders_800ExtraBold });
  // Without the font the app still works, in the phone's own lettering.
  return loaded || failed ? <DataProvider><SharingProvider><ReaderProvider><Screens /></ReaderProvider></SharingProvider></DataProvider> : null;
}

function Screens() {
  const c = useTheme();
  useEffect(() => { if (Platform.OS !== 'web') SystemUI.setBackgroundColorAsync(c.bg).catch(() => {}); }, [c]);
  const base = c.dark ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: c.bg, card: c.card, text: c.text, border: c.line, primary: c.accent } }}>
      {/* Every screen starts with the dark blue header, so the clock stays white in both modes. */}
      <StatusBar style="light" />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false, headerStyle: { backgroundColor: c.band }, headerTintColor: white, headerTitleStyle: { fontFamily: display, fontSize: 21 } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Lobby Scout' }} />
        <Stack.Screen name="club/[name]" options={{ title: 'Club', headerTitle: '' }} />
        <Stack.Screen name="player/[tag]" options={{ title: 'Player', headerTitle: '' }} />
        <Stack.Screen name="result" options={{ title: 'Match', presentation: 'modal' }} />
        <Stack.Screen name="share" options={{ title: 'Sharing', presentation: 'modal' }} />
      </Stack>
      <FirstLaunch />
    </ThemeProvider>
  );
}
