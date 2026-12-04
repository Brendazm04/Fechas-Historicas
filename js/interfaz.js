import { categories, safeUrl } from './api.js';
import { availableCenturies, filterEntries } from './filtros.js';

export const $ = id => document.getElementById(id);
export function element(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function periodLabel(n) {return 'Siglo ' + Math.abs(n) + (n < 0 ? ' a. C.' : '')}
function dateLabel(key) {
  const [month,day] = key.split('/');
  return new Date(2000,Number(month)-1,Number(day)).toLocaleDateString('es',{month:'long',day:'numeric'});
}
export function showResults({ favoritesOnly, favorites, rows, category, monthDay, note, onSave }) {
  const base = favoritesOnly ? favorites : rows.filter(x => x.category === category);
  $('tabs').hidden = favoritesOnly;
  $('tabs').style.display = favoritesOnly ? 'none' : '';
  for (const button of $('tabs').children) button.setAttribute('aria-pressed',button.dataset.category === category);
  $('saved').setAttribute('aria-pressed',favoritesOnly);
  $('count').textContent = favorites.length;
  $('heading').textContent = favoritesOnly ? 'Mis favoritos' : categories[category] + ' del ' + dateLabel(monthDay);
  const period = $('period').value;
  $('period').replaceChildren(new Option('Todos los siglos',''));
  const centuries = availableCenturies(base);
  for (const n of centuries) $('period').add(new Option(periodLabel(n),String(n)));
  if (centuries.includes(Number(period))) $('period').value = period;
  $('period').disabled = !centuries.length;
  const visible = filterEntries(base, $('period').value, $('query').value);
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
      const index = visible.indexOf(x);
      const persisted = onSave(x);
      ($('list').children[Math.min(index, $('list').children.length - 1)]?.querySelector('button') || $('saved')).focus({preventScroll:true});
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
