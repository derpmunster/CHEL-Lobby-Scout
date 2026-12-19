import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { server } from '../lib/server';
import { sync, waiting } from '../lib/sharing';
import { useData } from './DataProvider';
import { count } from './format';
import { Button, Card, Notice, P } from './kit';

interface Sharing { failed: boolean; retry: () => void; afterUpload: (job: () => Promise<void>) => Promise<void> }
const Context = createContext<Sharing>({ failed: false, retry: () => {}, afterUpload: (job) => job() });

/** Sends waiting matches shortly after a change, and again when the app is reopened. Never blocks saving. */
export function SharingProvider({ children }: { children: ReactNode }) {
  const { data, update } = useData();
  const [failed, setFailed] = useState(false);
  const latest = useRef(data);
  latest.current = data;
  /** Server jobs run one at a time, so a delete can't be overtaken by an upload that started earlier. */
  const line = useRef<Promise<void>>(Promise.resolve());

  const afterUpload = useCallback((job: () => Promise<void>) => {
    const done = line.current.then(job);
    line.current = done.catch(() => {});
    return done;
  }, []);
  const run = useCallback(() => afterUpload(async () => {
    const now = latest.current;
    if (!server || (!waiting(now).length && !now.toUnshare.length)) return;
    try { update(await sync(now, server)); setFailed(false); } catch { setFailed(true); }
  }), [update, afterUpload]);

  useEffect(() => { const t = setTimeout(run, 400); return () => clearTimeout(t); }, [data, run]);
  useEffect(() => { const sub = AppState.addEventListener('change', (s) => { if (s === 'active') run(); }); return () => sub.remove(); }, [run]);
  return <Context.Provider value={{ failed, retry: run, afterUpload }}>{children}</Context.Provider>;
}

/** The consent text. It must list everything in SharedGame, so change both together. */
export function ShareQuestion({ onDone }: { onDone?: () => void }) {
  const { data, update } = useData();
  const answer = (sharing: 'on' | 'off') => { update((d) => ({ ...d, sharing })); onDone?.(); };
  const saved = data.results.filter((r) => r.own).length;
  return (
    <>
      <P>Help build a shared record of EASHL clubs. Everyone using Lobby Scout can then see how a club has done, even before they’ve met it.</P>
      <Card>
        <P>Shared with everyone: both club names, the score, overtime, and when you played.</P>
        <P>Stays on your phone: gamertags, player results, notes and photos.</P>
      </Card>
      <P muted>{`${saved ? `This includes ${saved === 1 ? 'the match' : `all ${saved} matches`} you’ve already saved. ` : ''}Your uploads are stored under a random ID, not your name, and other users can’t see who uploaded what. You can stop or delete your uploads at any time in the Team tab.`}</P>
      <Button label="Share my scores" onPress={() => answer('on')} />
      <Button label="Keep everything on my phone" kind="plain" onPress={() => answer('off')} />
    </>
  );
}

/** The sharing controls in the Team tab. */
export function ShareSettings() {
  const { data, update } = useData();
  const { failed, retry, afterUpload } = useContext(Context);
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState<'ask' | 'busy' | 'failed' | null>(null);
  const uploaded = data.results.filter((r) => r.shared).length;
  const left = waiting(data).length;

  async function removeAll() {
    setDeleting('busy');
    // Stop first, so nothing new goes up while the old uploads come down.
    update((d) => ({ ...d, sharing: 'off' }));
    try {
      await afterUpload(() => server!.removeAll());
      update((d) => ({ ...d, toUnshare: [], results: d.results.map((r) => ({ ...r, shared: null })) }));
      setDeleting(null);
    } catch { setDeleting('failed'); }
  }

  if (data.sharing !== 'on' && asking) return <ShareQuestion onDone={() => setAsking(false)} />;
  return (
    <>
      <P muted>{data.sharing === 'on'
        ? `On. ${count(uploaded, 'match', 'matches')} shared${left ? `, ${left} waiting` : ''}. Only club names, scores and dates are sent.`
        : `Off. New matches stay on this phone.${uploaded ? ` ${count(uploaded, 'match', 'matches')} you shared earlier ${uploaded === 1 ? 'is' : 'are'} still online.` : ''}`}</P>
      {data.sharing === 'on' && !data.club.trim() && <Notice>Add your club name above. Matches can’t be shared without it.</Notice>}
      {failed && <><Notice tone="bad">The last upload didn’t go through. Your matches are safe on this phone.</Notice><Button label="Try again" kind="plain" onPress={retry} /></>}
      {data.sharing === 'on'
        ? <Button label="Stop sharing" kind="plain" onPress={() => update((d) => ({ ...d, sharing: 'off' }))} />
        : <Button label="Share my scores…" kind="plain" onPress={() => setAsking(true)} />}
      {deleting === 'failed' && <Notice tone="bad">Your uploads could not be deleted. Check your connection and try again.</Notice>}
      {uploaded > 0 && deleting !== 'ask' && <Button label={deleting === 'busy' ? 'Deleting…' : 'Delete my uploads'} kind="danger" icon="trash-outline" disabled={deleting === 'busy'} onPress={() => setDeleting('ask')} />}
      {deleting === 'ask' && (
        <Card>
          <P>Delete everything you’ve shared and stop sharing? The matches stay on this phone.</P>
          <Button label="Delete my uploads" kind="danger" onPress={removeAll} />
          <Button label="Keep them" kind="plain" onPress={() => setDeleting(null)} />
        </Card>
      )}
    </>
  );
}
