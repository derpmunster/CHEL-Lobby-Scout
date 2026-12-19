/**
 * Reads text on the phone itself: Apple Vision on iPhone, ML Kit on Android. Photos are never uploaded.
 * The native part is missing in Expo Go and on the web, where this returns null and the user types the names.
 */
export async function canReadPhotos(): Promise<boolean> {
  try { return (await import('expo-text-extractor')).isSupported; } catch { return false; }
}

export async function readPhoto(uri: string): Promise<string[] | null> {
  let ocr: typeof import('expo-text-extractor');
  try {
    ocr = await import('expo-text-extractor');
    if (!ocr.isSupported) return null;
  } catch {
    return null;
  }
  return ocr.extractTextFromImage(uri);
}
