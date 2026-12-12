export async function offlineReady(): Promise<boolean> {
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return false;
  try {
    const registration = await navigator.serviceWorker.register(new URL('./sw.js', location.href));
    if (registration.active) return true;
    const ready = await Promise.race([navigator.serviceWorker.ready, new Promise<null>(resolve => setTimeout(() => resolve(null), 7000))]);
    return Boolean(ready);
  } catch { return false; }
}
