import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { emptyData, parseData } from '../lib/store';
import type { AppData } from '../lib/types';
import { SharingProvider } from './Sharing';

const KEY = 'lobby-scout';
interface Store { data: AppData; update: (change: (d: AppData) => AppData) => void; problem: string | null }
const Context = createContext<Store | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const latest = useRef<AppData>(emptyData());
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    (async () => {
      let text: string | null = null;
      try {
        text = await AsyncStorage.getItem(KEY);
        if (text) latest.current = parseData(text);
      } catch {
        // Keep the unreadable copy, so saving new data can't destroy it.
        if (text) await AsyncStorage.setItem(`${KEY}-unreadable-${Date.now()}`, text).catch(() => {});
        setProblem('Saved data could not be read, so the app started empty. The old copy was kept on this phone.');
      }
      setData(latest.current);
    })();
  }, []);

  const update = useCallback((change: (d: AppData) => AppData) => {
    latest.current = change(latest.current);
    setData(latest.current);
    const text = JSON.stringify(latest.current);
    queue.current = queue.current.then(() => AsyncStorage.setItem(KEY, text))
      .then(() => setProblem(null), () => setProblem('Your last change could not be saved. Check the free space on your phone.'));
  }, []);

  const value = useMemo(() => (data ? { data, update, problem } : null), [data, update, problem]);
  return value ? <Context.Provider value={value}><SharingProvider>{children}</SharingProvider></Context.Provider> : null;
}

export function useData(): Store {
  const s = useContext(Context);
  if (!s) throw new Error('useData needs DataProvider');
  return s;
}
