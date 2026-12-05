import { categories, getDayEvents } from './api.js';
import { readFavorites, toggleFavorite } from './favoritos.js';
import { byId, focusFavoriteButton, focusRandomCard, showCalendar, showResults } from './interfaz.js';

//Control principal y coordinación de módulos.
const state = {
  category: 'events',
  monthDay: '',
  entries: [],
  favorites: readFavorites(),
  favoritesOnly: false,
  notice: '',
  loadFailed: false
};
let activeRequest;

function render() {
  showResults(state, saveEntry, loadDay);
}

function saveEntry(entry, index) {
  const { updated, persisted } = toggleFavorite(state.favorites, entry);
  state.favorites = updated;
  render();
  focusFavoriteButton(index);
  if (!persisted) {
    byId('status').textContent = 'Los cambios en favoritos solo se conservarán durante esta sesión.';
  }
}

async function loadDay() {
  const selectedDate = byId('date').value;
  if (!selectedDate) return;

  activeRequest?.abort();
  activeRequest = new AbortController();
  const { signal } = activeRequest;
  const [, month, day] = selectedDate.split('-');
  state.monthDay = `${month}/${day}`;
  state.favoritesOnly = false;
  state.entries = [];
  state.notice = 'Consultando Wikipedia…';
  state.loadFailed = false;
  byId('period').value = '';
  showCalendar(new Date(selectedDate + 'T12:00:00'));
  render();

  const result = await getDayEvents(state.monthDay, signal);
  if (signal.aborted) return;
  state.entries = result?.rows ?? [];
  state.notice = result?.note ?? 'No se pudo consultar Wikipedia.';
  state.loadFailed = !result;
  render();
}

function toggleFavoritesView() {
  state.favoritesOnly = !state.favoritesOnly;
  byId('query').value = '';
  byId('period').value = '';
  render();
}

function initialize() {
  for (const [category, label] of Object.entries(categories)) {
    const tab = document.createElement('button');
    tab.textContent = label;
    tab.dataset.category = category;
    tab.onclick = () => {
      state.category = category;
      byId('period').value = '';
      render();
    };
    byId('tabs').append(tab);
  }
  byId('saved').onclick = toggleFavoritesView;
  byId('random').onclick = focusRandomCard;
  byId('query').oninput = render;
  byId('period').onchange = render;
  byId('date').onchange = loadDay;

  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  byId('date').value = [today.getFullYear(), month, day].join('-');
  loadDay();
}

initialize();
