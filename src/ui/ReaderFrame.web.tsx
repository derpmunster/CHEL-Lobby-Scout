import { useEffect, useImperativeHandle, useRef } from 'react';
import type { ReaderFrameProps } from './ReaderFrame';

export function ReaderFrame({ ref, uri, onMessage }: ReaderFrameProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  useImperativeHandle(ref, () => ({ send: (json) => frame.current?.contentWindow?.postMessage(`{"reader":${json}}`, '*') }));
  useEffect(() => {
    const hear = (e: MessageEvent) => { if (e.source === frame.current?.contentWindow && typeof e.data === 'string') onMessage(e.data); };
    window.addEventListener('message', hear);
    return () => window.removeEventListener('message', hear);
  }, [onMessage]);
  return <iframe ref={frame} src={uri} title="Photo reader" aria-hidden tabIndex={-1} style={{ position: 'absolute', width: 1, height: 1, border: 0, opacity: 0 }} />;
}
