//Consumo y procesamiento de la API.
export const categories = {
  events: 'Eventos',
  births: 'Nacimientos',
  deaths: 'Fallecimientos',
  holidays: 'Festividades'
};

const feedUrl = 'https://api.wikimedia.org/feed/v1/wikipedia';
const timeoutMs = 8000;
const cacheByDay = new Map();

export function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function normalizeFeed(feed, monthDay, language) {
  const entries = [];
  for (const category of Object.keys(categories)) {
    if (!Array.isArray(feed?.[category])) {
      throw new Error('Falta una categoría en la respuesta de Wikimedia.');
    }
    for (const item of feed[category]) {
      if (typeof item?.text !== 'string' || !item.text) continue;
      const page = item.pages?.[0];
      const searchTerm = encodeURIComponent(page?.title || item.text);
      entries.push({
        // La identidad también la usan los favoritos guardados en versiones anteriores.
        id: JSON.stringify([monthDay, category, item.year, item.text]),
        category,
        key: monthDay,
        lang: language,
        text: item.text,
        year: Number.isInteger(item.year) ? item.year : null,
        image: safeUrl(page?.thumbnail?.source),
        url: safeUrl(page?.content_urls?.desktop?.page)
          || `https://${language}.wikipedia.org/wiki/Special:Search?search=${searchTerm}`
      });
    }
  }
  return entries;
}

async function fetchFeed(url, signal) {
  const request = new AbortController();
  const cancel = () => request.abort();
  signal.throwIfAborted();
  signal.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, timeoutMs);
  try {
    const response = await fetch(url, { signal: request.signal });
    if (!response.ok) throw new Error(`Wikimedia respondió con HTTP ${response.status}.`);
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
}

export async function getDayEvents(monthDay, signal) {
  if (cacheByDay.has(monthDay)) return cacheByDay.get(monthDay);

  for (const language of ['es', 'en']) {
    try {
      const feed = await fetchFeed(`${feedUrl}/${language}/onthisday/all/${monthDay}`, signal);
      const result = {
        rows: normalizeFeed(feed, monthDay, language),
        note: language === 'en' ? 'Contenido en inglés' : ''
      };
      cacheByDay.set(monthDay, result);
      return result;
    } catch {
      // Un cambio de fecha cancela ambos idiomas. Un fallo de la fuente permite probar la siguiente.
      if (signal.aborted) return null;
    }
  }
  return null;
}
