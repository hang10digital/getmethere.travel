/**
 * Each page's code is downloaded the first time you open it. After a new deploy the old files are
 * gone, so a tab that was open before the deploy can't load pages it hasn't visited yet. These are
 * the errors that shows up as; a full reload picks up the new version and fixes it.
 */
export function isChunkLoadError(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const { name, message } = error as { name?: string; message?: string };
  const text = `${name ?? ''} ${message ?? ''}`;
  return (
    name === 'AsyncRequireError' ||
    name === 'ChunkLoadError' ||
    /Loading module .* failed/i.test(text) ||
    /Requiring unknown module/i.test(text) ||
    /Unexpected token '<'/i.test(text) ||
    /Failed to fetch dynamically imported module/i.test(text) ||
    /Importing a module script failed/i.test(text)
  );
}

const RELOAD_KEY = 'gmt-reloaded-for-new-version';

/** Reload the page to pick up the new version, at most once a minute so a real outage can't loop. */
export function reloadForNewVersion(): boolean {
  if (typeof window === 'undefined' || typeof window.location?.reload !== 'function' || typeof document === 'undefined') return false;
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < 60_000) return false;
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // sessionStorage can be blocked; reload anyway, the browser will stop a tight loop.
  }
  window.location.reload();
  return true;
}

/**
 * A page can fail to load its code before any React error boundary exists: an old tab (or a tab the
 * browser restored from its cache) asks for the root layout's files from before a deploy, they're gone,
 * and the page stays blank white (Mark, 2026-12-17). These listeners catch that outside React and reload
 * once to the new version. Installed from the app's entry file (index.ts), so they run before any page code.
 */
export function installChunkReload() {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function' || typeof document === 'undefined') return;
  const onError = (error: unknown) => {
    if (isChunkLoadError(error)) reloadForNewVersion();
  };
  window.addEventListener('error', (e) => onError((e as ErrorEvent).error ?? { message: (e as ErrorEvent).message }));
  window.addEventListener('unhandledrejection', (e) => onError((e as PromiseRejectionEvent).reason));
}
