import { Asset } from 'expo-asset';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Box, Page } from '../lib/types';
import { ReaderFrame } from './ReaderFrame';

export interface Reader {
  /** Starts loading the engine, so it's ready by the time a photo is taken. */
  warm: () => void;
  /** All text in a photo, given as a data URL. Progress runs from 0 to 1. */
  words: (url: string, onProgress: (p: number) => void) => Promise<Page>;
  /** The text in each box of the last photo. */
  cells: (boxes: Box[]) => Promise<string[]>;
}
interface Job { json: string; done: (value: never) => void; fail: (e: Error) => void; progress?: (p: number) => void }
const SILENCE = 60_000;
const Context = createContext<Reader | null>(null);

export function ReaderProvider({ children }: { children: ReactNode }) {
  const [uri, setUri] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const frame = useRef<{ send: (json: string) => void }>(null);
  const state = useRef({ loading: false, ready: false, next: 1, jobs: new Map<number, Job>(), timer: undefined as ReturnType<typeof setTimeout> | undefined });

  /** Drops the engine and everything it was doing. The next photo starts a new one. */
  const stop = useCallback((why: string) => {
    const s = state.current;
    clearTimeout(s.timer);
    const jobs = [...s.jobs.values()];
    s.jobs.clear();
    s.ready = false; s.loading = false;
    setUri(null); setRound((r) => r + 1);
    for (const j of jobs) j.fail(new Error(why));
  }, []);
  const watch = useCallback(() => {
    const s = state.current;
    clearTimeout(s.timer);
    if (s.jobs.size) s.timer = setTimeout(() => stop('The reader stopped answering.'), SILENCE);
  }, [stop]);

  const hear = useCallback((text: string) => {
    const s = state.current;
    const m = JSON.parse(text) as { ready?: boolean; id?: number; progress?: number; value?: never; error?: string };
    if (m.ready === false) { stop(m.error ?? 'The reader could not start.'); return; }
    if (m.ready) { s.ready = true; for (const j of s.jobs.values()) frame.current?.send(j.json); }
    const job = m.id === undefined ? undefined : s.jobs.get(m.id);
    if (job && m.progress !== undefined) job.progress?.(m.progress);
    else if (job) {
      s.jobs.delete(m.id!);
      if (m.error) job.fail(new Error(m.error)); else job.done(m.value!);
    }
    watch();
  }, [stop, watch]);

  const reader = useMemo((): Reader => {
    const warm = () => {
      const s = state.current;
      if (s.loading) return;
      s.loading = true;
      const asset = Asset.fromModule(require('../../assets/reader.html'));
      asset.downloadAsync().then(() => setUri(asset.localUri ?? asset.uri), () => stop('The reader could not be loaded.'));
    };
    const ask = <T,>(message: object, progress?: (p: number) => void) => new Promise<T>((done, fail) => {
      const s = state.current;
      const id = s.next++;
      const json = JSON.stringify({ ...message, id });
      s.jobs.set(id, { json, done: done as Job['done'], fail, progress });
      if (s.ready) frame.current?.send(json); else warm();
      watch();
    });
    return { warm, words: (url, onProgress) => ask<Page>({ do: 'photo', url }, onProgress), cells: (boxes) => ask<string[]>({ do: 'cells', boxes }) };
  }, [stop, watch]);

  const gone = useCallback(() => stop('The reader was closed.'), [stop]);
  return <Context.Provider value={reader}>{children}{uri && <ReaderFrame key={round} ref={frame} uri={uri} onMessage={hear} onGone={gone} />}</Context.Provider>;
}

export function useReader(): Reader {
  const r = useContext(Context);
  if (!r) throw new Error('useReader needs ReaderProvider');
  return r;
}
