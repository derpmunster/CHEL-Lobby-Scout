import { useImperativeHandle, useRef, type Ref } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export interface ReaderFrameProps { ref: Ref<{ send: (json: string) => void }>; uri: string; onMessage: (text: string) => void; onGone: () => void }

/** The reader page in a hidden web view. It runs on the phone and can't reach the internet. */
export function ReaderFrame({ ref, uri, onMessage, onGone }: ReaderFrameProps) {
  const view = useRef<WebView<object>>(null);
  useImperativeHandle(ref, () => ({ send: (json) => view.current?.injectJavaScript(`window.readerJob(${json});true;`) }));
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', width: 1, height: 1, opacity: 0.01, overflow: 'hidden' }}>
      <WebView<object> ref={view} source={{ uri }} originWhitelist={['file://*']} allowFileAccess allowingReadAccessToURL={uri} onMessage={(e) => onMessage(e.nativeEvent.data)}
        onError={onGone} onContentProcessDidTerminate={onGone} onRenderProcessGone={onGone} />
    </View>
  );
}
