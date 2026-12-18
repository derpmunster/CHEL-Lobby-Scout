import { useEffect, useState } from 'react';

/** Runs a lookup when `key` changes. `undefined` while loading. */
export function useLookup<T>(key: string, run: () => Promise<T>): { value: T | undefined; failed: boolean } {
  const [state, setState] = useState<{ key: string; value?: T; failed: boolean }>({ key: '', failed: false });
  useEffect(() => {
    let live = true;
    run().then((value) => live && setState({ key, value, failed: false }), () => live && setState({ key, failed: true }));
    return () => { live = false; };
    // `run` is rebuilt every render; `key` says when its inputs really changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state.key === key ? { value: state.value, failed: state.failed } : { value: undefined, failed: false };
}
