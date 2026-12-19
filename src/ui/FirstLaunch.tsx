import { useRef, useState, type ComponentRef } from 'react';
import { Modal, Text, View, type TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useData } from './DataProvider';
import { Button, Field } from './kit';
import { display, white } from './palette';
import { RinkBand } from './rink';
import { useTheme } from './theme';

/** A short popup over the app on first launch. It sits near the top, so the keyboard never covers it. */
export function FirstLaunch() {
  const { data, update } = useData();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [club, setClub] = useState(data.club);
  const [me, setMe] = useState(data.me);
  const tag = useRef<ComponentRef<typeof TextInput>>(null);
  const start = () => update((d) => ({ ...d, onboarded: true, club: club.trim(), me: me.trim() }));
  const skip = () => update((d) => ({ ...d, onboarded: true }));
  return (
    <Modal visible={!data.onboarded} transparent animationType="fade" statusBarTranslucent onRequestClose={skip}>
      <View style={{ flex: 1, backgroundColor: 'rgba(4, 10, 26, 0.72)', paddingTop: insets.top + 56, paddingHorizontal: 20 }}>
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 440, alignSelf: 'center', backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 20, overflow: 'hidden' }}>
          <RinkBand faint><Text accessibilityRole="header" style={{ color: white, fontFamily: display, fontSize: 28, lineHeight: 34, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 }}>Who are you playing as?</Text></RinkBand>
          <View style={{ padding: 20, paddingBottom: 12, gap: 14 }}>
          <Field label="Club" value={club} onChangeText={setClub} placeholder="Your club’s name" maxLength={40} autoFocus autoCorrect={false} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => tag.current?.focus()} />
          <Field ref={tag} label="Your gamertag" value={me} onChangeText={setMe} placeholder="Your name in the game" autoCapitalize="none" autoCorrect={false} returnKeyType="done" onSubmitEditing={() => club.trim() && start()} />
          <Button label="Start" disabled={!club.trim()} onPress={start} />
          <Button label="Skip" kind="quiet" onPress={skip} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
