//Presentación dinámica de resultados.
import { categories, safeUrl } from './api.js';
import { availableCenturies, filterEntries } from './filtros.js';

export function byId(id) {
  return document.getElementById(id);
}

function createElement(tag, text, className) {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function dayLabel(monthDay) {
  const [month, day] = monthDay.split('/').map(Number);
  // Un año bisiesto permite mostrar también el 29 de febrero.
  return new Date(2000, month - 1, day).toLocaleDateString('es', { month: 'long', day: 'numeric' });
}

export function showCalendar(date) {
  byId('month').textContent = date.toLocaleDateString('es', { month: 'long' });
  byId('day').textContent = date.getDate();
  byId('weekday').textContent = date.toLocaleDateString('es', { weekday: 'long' });
}

function updatePeriods(entries) {
  const select = byId('period');
  const previousPeriod = select.value;
  const centuries = availableCenturies(entries);
  select.replaceChildren(new Option('Todos los siglos', ''));
  for (const century of centuries) {
    const era = century < 0 ? ' a. C.' : '';
    select.add(new Option(`Siglo ${Math.abs(century)}${era}`, String(century)));
  }
  if (centuries.includes(Number(previousPeriod))) select.value = previousPeriod;
  select.disabled = centuries.length === 0;
}

function yearLabel(year) {
  if (year == null) return 'Anual';
  return year < 0 ? `${-year} a. C.` : String(year);
}

function createCard(entry, isSaved, showDate, onSave) {
  const card = createElement('article', null, 'entry');
  card.tabIndex = -1;
  const body = createElement('div');
  card.append(createElement('span', yearLabel(entry.year), 'year'), body);
  if (showDate) body.append(createElement('small', `${dayLabel(entry.key)} · ${categories[entry.category]}`));

  const description = createElement('p', entry.text);
  description.lang = entry.lang;
  const save = createElement('button', isSaved ? 'Guardado' : 'Guardar', 'save');
  save.setAttribute('aria-pressed', isSaved);
  save.onclick = onSave;
  body.append(description, save);

  const articleUrl = safeUrl(entry.url);
  if (articleUrl) {
    const link = createElement('a', 'Leer más');
    link.href = articleUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    body.append(link);
  }
  const imageUrl = safeUrl(entry.image);
  if (imageUrl) {
    const image = createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.onerror = () => image.remove();
    image.src = imageUrl;
    card.append(image);
  }
  return card;
}

function resultCount(count) {
  if (count === 0) return 'Sin resultados.';
  return count === 1 ? '1 resultado' : `${count} resultados`;
}

export function showResults(state, onSave, onRetry) {
  const { category, favoritesOnly, favorites, entries, monthDay, notice, loadFailed } = state;
  const selection = favoritesOnly ? favorites : entries.filter(entry => entry.category === category);
  byId('tabs').hidden = favoritesOnly;
  for (const tab of byId('tabs').children) {
    tab.setAttribute('aria-pressed', tab.dataset.category === category);
  }
  byId('saved').setAttribute('aria-pressed', favoritesOnly);
  byId('count').textContent = favorites.length;
  byId('heading').textContent = favoritesOnly ? 'Mis favoritos' : `${categories[category]} del ${dayLabel(monthDay)}`;

  updatePeriods(selection);
  const visible = filterEntries(selection, byId('period').value, byId('query').value);
  byId('random').disabled = visible.length === 0;
  const savedIds = new Set(favorites.map(entry => entry.id));
  const cards = visible.map((entry, index) =>
    createCard(entry, savedIds.has(entry.id), favoritesOnly, () => onSave(entry, index))
  );
  byId('list').replaceChildren(...cards);

  let message = resultCount(visible.length);
  if (favoritesOnly && favorites.length === 0) message = 'Aún no has guardado favoritos.';
  if (!favoritesOnly && notice) message = entries.length ? `${notice} · ${message}` : notice;
  const status = byId('status');
  status.textContent = message;
  if (!favoritesOnly && loadFailed) {
    const retry = createElement('button', 'Reintentar');
    retry.onclick = onRetry;
    status.append(' ', retry);
  }
}

export function focusFavoriteButton(index) {
  const cards = byId('list').children;
  const card = cards[Math.min(index, cards.length - 1)];
  const button = card?.querySelector('button') ?? byId('saved');
  button.focus({ preventScroll: true });
}

export function focusRandomCard() {
  const cards = byId('list').children;
  const card = cards[Math.floor(Math.random() * cards.length)];
  if (card) {
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'center' });
  }
}
