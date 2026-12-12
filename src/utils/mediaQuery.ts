// Older WebKit exposes MediaQueryList callbacks without the EventTarget API.
export function listenMediaChange(query: MediaQueryList, sync: () => void) {
  if (typeof query.addEventListener === 'function') {
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }
  query.addListener?.(sync);
  return () => query.removeListener?.(sync);
}
