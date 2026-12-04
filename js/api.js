export const categories = {events:'Eventos', births:'Nacimientos', deaths:'Fallecimientos', holidays:'Festividades'};
const cache = new Map();

export function safeUrl(value) {
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; }
}
function normalize(feed, key, lang) {
  if (!Object.keys(categories).every(k => Array.isArray(feed[k]))) throw Error('Feed incompleto');
  return Object.keys(categories).flatMap(category => feed[category].filter(x => x.text).map(x => {
    const page = x.pages?.[0];
    return {id:JSON.stringify([key,category,x.year,x.text]),category,key,lang,text:x.text,
      year:Number.isInteger(x.year) ? x.year : null, image:safeUrl(page?.thumbnail?.source),
      url:safeUrl(page?.content_urls?.desktop?.page) || 'https://' + lang + '.wikipedia.org/wiki/Special:Search?search=' + encodeURIComponent(page?.title || x.text)};
  }));
}
const WIKIMEDIA_FEED_URL = 'https://api.wikimedia.org/feed/v1/wikipedia';
const REQUEST_TIMEOUT_MS = 8000;

async function fetchFeed(url, signal) {
  const request = new AbortController();
  const cancel = () => request.abort();
  signal.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, { signal: request.signal });
    if (!response.ok) throw new Error(`Error HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
}

export async function getDayEvents(monthDay, signal) {
  if (cache.has(monthDay)) return cache.get(monthDay);

  for (const lang of ['es', 'en']) {
    const url = [WIKIMEDIA_FEED_URL, lang, 'onthisday/all', monthDay].join('/');
    try {
      const feed = await fetchFeed(url, signal);
      const result = {
        rows: normalize(feed, monthDay, lang),
        note: lang === 'en' ? 'Contenido en inglés' : ''
      };
      cache.set(monthDay, result);
      return result;
    } catch {
      // Al cambiar de fecha, se cancela la búsqueda. Para otros fallos, se prueba la siguiente fuente.
      if (signal.aborted) return null;
    }
  }
  return null;
}
