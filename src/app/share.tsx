import { useRouter } from 'expo-router';
import { Text } from 'react-native';
import { Screen } from '../ui/kit';
import { ShareQuestion } from '../ui/Sharing';
import { display, white } from '../ui/palette';

/** Asked once, after the first saved match. */
export default function ShareScreen() {
  const router = useRouter();
  return (
    <Screen hero={<Text accessibilityRole="header" style={{ color: white, fontFamily: display, fontSize: 30, lineHeight: 36 }}>Match saved. Share your scores?</Text>}>
      <ShareQuestion onDone={() => router.back()} />
    </Screen>
  );
}
