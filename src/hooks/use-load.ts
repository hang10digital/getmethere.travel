import { useEffect, useState } from 'react';

/** Runs an async loader whenever `key` changes. `loading` is true until the load for the current key settles. */
export function useLoad(load: () => Promise<unknown>, key: string) {
  const [result, setResult] = useState<{ key: string; error: string | null } | null>(null);
  useEffect(() => {
    let live = true;
    load().then(
      () => live && setResult({ key, error: null }),
      (e: Error) => live && setResult({ key, error: e.message }),
    );
    return () => {
      live = false;
    };
    // The loader is re-created every render; `key` says when to run it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { loading: result?.key !== key, error: result?.key === key ? result.error : null };
}
