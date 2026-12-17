import { useEffect, useState } from 'react';

/** Runs an async loader whenever `key` changes. `loading` is true until the load for the current key settles. */
export function useLoad(load: () => Promise<unknown>, key: string) {
  const [result, setResult] = useState<{ key: string; error: string | null } | null>(null);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = (retry: boolean) =>
      load().then(
        () => live && setResult({ key, error: null }),
        (e: Error) => {
          if (!live) return;
          // A dropped phone connection shows up as "Load failed" / "Failed to fetch": try once more.
          if (retry && isNetworkError(e)) timer = setTimeout(() => run(false), 1500);
          else setResult({ key, error: friendly(e) });
        },
      );
    run(true);
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
    // The loader is re-created every render; `key` says when to run it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { loading: result?.key !== key, error: result?.key === key ? result.error : null };
}

const isNetworkError = (e: Error) => /load failed|failed to fetch|network request failed|networkerror/i.test(e?.message ?? '');
const friendly = (e: Error) => (isNetworkError(e) ? 'Couldn’t reach the server. Check your connection and try again.' : e.message);
