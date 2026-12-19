import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { Button, Notice, P } from './kit';
import { useReader, type Reader } from './Reader';
import { useTheme } from './theme';

const LONGEST = 2600;

export interface Photo { uri: string | null; progress: number | null; message: string; pick: (from: 'camera' | 'library') => void; clear: () => void }

/** Takes or picks a photo and reads it. `read` returns what to tell the user. */
export function usePhoto(read: (url: string, reader: Reader, onProgress: (p: number) => void) => Promise<string>): Photo {
  const reader = useReader();
  const [uri, setUri] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState('');

  async function pick(from: 'camera' | 'library') {
    reader.warm();
    setMessage('');
    try {
      if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
        setMessage('Camera access is off. Allow it in your phone settings, or choose a screenshot instead.');
        return;
      }
      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
      const picked = from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
      if (picked.canceled) return;
      const { uri: source, width, height } = picked.assets[0];
      setUri(source); setProgress(0);
      const work = ImageManipulator.manipulate(source);
      if (Math.max(width, height) > LONGEST) work.resize(width > height ? { width: LONGEST } : { height: LONGEST });
      const small = await (await work.renderAsync()).saveAsync({ base64: true, compress: 0.9, format: SaveFormat.JPEG });
      setMessage(await read(`data:image/jpeg;base64,${small.base64}`, reader, setProgress));
    } catch {
      setMessage('The photo could not be read. Try again, or type it in.');
    } finally {
      setProgress(null);
    }
  }
  return { uri, progress, message, pick, clear: () => { setUri(null); setMessage(''); } };
}

/** The two photo buttons, then the photo with how the reading is going. */
export function PhotoPicker({ photo, camera, main = false, buttons = true }: { photo: Photo; camera: string; main?: boolean; buttons?: boolean }) {
  const { warm } = useReader();
  const c = useTheme();
  useEffect(() => { if (main) warm(); }, [main, warm]);
  const busy = photo.progress !== null;
  return (
    <>
      {buttons && !busy && <>
        <Button label={camera} icon="camera" kind={main ? 'main' : 'plain'} onPress={() => photo.pick('camera')} />
        <Button label="Choose a screenshot" icon="image-outline" kind="plain" onPress={() => photo.pick('library')} />
      </>}
      {photo.uri && <Image source={{ uri: photo.uri }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 14, backgroundColor: c.card }} resizeMode="contain" accessibilityLabel="Your photo" />}
      {busy && (
        <View style={{ gap: 8 }}>
          <View accessibilityRole="progressbar" accessibilityLabel="Reading the photo" style={{ height: 8, borderRadius: 4, backgroundColor: c.line, overflow: 'hidden' }}>
            <View style={{ height: 8, width: `${Math.max(6, photo.progress! * 100)}%`, backgroundColor: c.orange }} />
          </View>
          <P muted>Reading the photo. This takes a few seconds and stays on your phone.</P>
        </View>
      )}
      {!!photo.message && <Notice>{photo.message}</Notice>}
    </>
  );
}
