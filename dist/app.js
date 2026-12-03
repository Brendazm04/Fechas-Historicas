const $ = id => document.getElementById(id);
const categories = {events:'Eventos', births:'Nacimientos', deaths:'Fallecimientos', holidays:'Festividades'};
const cache = new Map();
let category = 'events', favoritesOnly = false, rows = [], visible = [], note = '', activeRequest;
let favorites = [];
try {
  const stored = JSON.parse(localStorage.getItem('almanaque.favoritos') || '[]');
  if (Array.isArray(stored)) favorites = stored.filter(item => item && typeof item.text === 'string' && categories[item.category]);
} catch {}
function element(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function safeUrl(value) {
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
function century(year) {return year == null ? null : year > 0 ? Math.ceil(year/100) : -Math.ceil(Math.abs(year)/100)}
function periodLabel(n) {return 'Siglo ' + Math.abs(n) + (n < 0 ? ' a. C.' : '')}
function fold(text) {return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function dateLabel(key) {
  const [month,day] = key.split('/');
  return new Date(2000,Number(month)-1,Number(day)).toLocaleDateString('es',{month:'long',day:'numeric'});
}
function render() {
  const base = favoritesOnly ? favorites : rows.filter(x => x.category === category);
  $('tabs').hidden = favoritesOnly;
  $('tabs').style.display = favoritesOnly ? 'none' : '';
  for (const button of $('tabs').children) button.setAttribute('aria-pressed',button.dataset.category === category);
  $('saved').setAttribute('aria-pressed',favoritesOnly);
  $('count').textContent = favorites.length;
  $('heading').textContent = favoritesOnly ? 'Mis favoritos' : categories[category] + ' del ' + dateLabel($('date').value.slice(5).replace('-','/'));
  const period = $('period').value;
  $('period').replaceChildren(new Option('Todos los siglos',''));
  const centuries = [...new Set(base.map(x=>century(x.year)).filter(x=>x!==null))].sort((a,b)=>a-b);
  for (const n of centuries) $('period').add(new Option(periodLabel(n),String(n)));
  if (centuries.includes(Number(period))) $('period').value = period;
  $('period').disabled = !centuries.length;
  visible = base.filter(x=>(!$('period').value || String(century(x.year)) === $('period').value) && fold(x.text).includes(fold($('query').value.trim())))
    .sort((a,b)=>(a.year ?? Infinity)-(b.year ?? Infinity));
  $('random').disabled = !visible.length;
  const status = visible.length ? visible.length + (visible.length===1?' resultado':' resultados') : favoritesOnly && !base.length ? 'Aún no has guardado favoritos.' : 'Sin resultados.';
  $('status').textContent = !favoritesOnly && note ? note + (rows.length ? ' · '+status : '') : status;
  const savedIds = new Set(favorites.map(x=>x.id));
  $('list').replaceChildren(...visible.map(x=>{
    const card = element('article',null,'entry');
    card.tabIndex = -1;
    card.append(element('span',x.year == null ? 'Anual' : x.year < 0 ? -x.year+' a. C.' : x.year,'year'));
    const body = element('div');
    if (favoritesOnly) body.append(element('small',dateLabel(x.key)+' · '+categories[x.category]));
    const description = element('p',x.text);
    description.lang = x.lang;
    const save = element('button',savedIds.has(x.id)?'Guardado':'Guardar','save');
    save.setAttribute('aria-pressed',savedIds.has(x.id));
    save.onclick = () => {
      favorites = savedIds.has(x.id) ? favorites.filter(f=>f.id!==x.id) : [...favorites,x];
      let persisted = true;
      try { localStorage.setItem('almanaque.favoritos',JSON.stringify(favorites)); } catch { persisted = false; }
      const index = visible.indexOf(x);
      render();
      ($('list').children[Math.min(index,visible.length-1)]?.querySelector('button') || $('saved')).focus({preventScroll:true});
      if (!persisted) $('status').textContent = 'Los cambios en favoritos solo se conservarán durante esta sesión.';
    };
    const link = element('a','Leer más');
    link.href = safeUrl(x.url); link.target = '_blank'; link.rel = 'noopener noreferrer';
    body.append(description,save,link);card.append(body);
    if (safeUrl(x.image)) {
      const img = element('img'); img.alt = ''; img.loading='lazy'; img.src=x.image; img.onerror=()=>img.remove(); card.append(img);
    }
    return card;
  }));
}
const WIKIMEDIA_FEED_URL = 'https://api.wikimedia.org/feed/v1/wikipedia';
const REQUEST_TIMEOUT_MS = 8000;

function daySources(monthDay) {
  const sources = ['es', 'en'].map(lang => ({
    lang,
    url: `${WIKIMEDIA_FEED_URL}/${lang}/onthisday/all/${monthDay}`,
    note: lang === 'en' ? 'Contenido en inglés' : ''
  }));

  if (monthDay === '12/03') {
    sources.push({
      lang: 'es',
      url: './12-03.json',
      snapshot: true,
      note: 'Copia guardada de Wikipedia'
    });
  }
  return sources;
}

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

async function getDayEvents(monthDay, signal) {
  if (cache.has(monthDay)) return cache.get(monthDay);

  const sources = daySources(monthDay);
  for (const source of sources) {
    try {
      const feed = await fetchFeed(source.url, signal);
      const result = {
        rows: normalize(feed, monthDay, source.lang),
        note: source.note
      };
      if (!source.snapshot) cache.set(monthDay, result);
      return result;
    } catch {
      // Al cambiar de fecha, se cancela la búsqueda. Para otros fallos, se prueba la siguiente fuente.
      if (signal.aborted) return null;
    }
  }
  return null;
}

async function loadDay() {
  const selectedDate = $('date').value;
  if (!selectedDate) return;

  activeRequest?.abort();
  const controller = new AbortController();
  activeRequest = controller;

  const date = new Date(selectedDate + 'T12:00:00');
  const monthDay = selectedDate.slice(5).replace('-', '/');
  for (const [id, format] of [['month', 'long'], ['day', 'numeric'], ['weekday', 'long']]) {
    $(id).textContent = date.toLocaleDateString('es', { [id]: format });
  }
  favoritesOnly = false;
  rows = [];
  note = 'Consultando Wikipedia…';
  $('period').value = '';
  render();

  const result = await getDayEvents(monthDay, controller.signal);
  if (controller.signal.aborted) return;

  rows = result?.rows ?? [];
  note = result?.note ?? 'No se pudo consultar Wikipedia.';
  render();
  if (!result && !favoritesOnly) {
    const retry = element('button', 'Reintentar');
    retry.onclick = loadDay;
    $('status').append(' ', retry);
  }
}
for (const [key,label] of Object.entries(categories)) {
  const tab=element('button',label);tab.dataset.category=key;tab.onclick=()=>{category=key;$('period').value='';render()};
  $('tabs').append(tab);
}
$('saved').onclick=()=>{favoritesOnly=!favoritesOnly;$('query').value='';$('period').value='';render()};
$('random').onclick=()=>{
  const index=Math.floor(Math.random()*visible.length);
  const card=$('list').children[index];
  if (card) {card.focus({preventScroll:true});card.scrollIntoView({block:'center'});}
};
$('query').oninput=render;$('period').onchange=render;$('date').onchange=loadDay;
const today=new Date();
$('date').value=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
loadDay();
