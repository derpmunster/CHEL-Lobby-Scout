import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { Screen } from '../ui/kit';
import { ShareQuestion } from '../ui/Sharing';
import { c } from '../ui/theme';

/** Asked once, after the first saved match. */
export default function ShareScreen() {
  const router = useRouter();
  return (
    <Screen>
      <Text accessibilityRole="header" style={{ color: c.text, fontSize: 26, fontWeight: '800' }}>Match saved. Share your scores?</Text>
      <ShareQuestion onDone={() => router.back()} />
    </Screen>
  );
}
