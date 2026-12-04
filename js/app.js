import { categories, getDayEvents } from './api.js';
import { $, element, showResults } from './interfaz.js';
import { readFavorites, toggleFavorite } from './favoritos.js';

let category = 'events';
let favoritesOnly = false;
let rows = [];
let note = '';
let monthDay;
let activeRequest;
let favorites = readFavorites();

function onSave(entry) {
  const { updated, persisted } = toggleFavorite(favorites, entry);
  favorites = updated;
  render();
  return persisted;
}

function render() {
  showResults({ favoritesOnly, favorites, rows, category, monthDay, note, onSave });
}

async function loadDay() {
  const selectedDate = $('date').value;
  if (!selectedDate) return;

  activeRequest?.abort();
  const controller = new AbortController();
  activeRequest = controller;

  const date = new Date(selectedDate + 'T12:00:00');
  const [, month, day] = selectedDate.split('-');
  monthDay = month + '/' + day;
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
for (const [key, label] of Object.entries(categories)) {
  const tab = element('button', label);
  tab.dataset.category = key;
  tab.onclick = () => {
    category = key;
    $('period').value = '';
    render();
  };
  $('tabs').append(tab);
}

$('saved').onclick = () => {
  favoritesOnly = !favoritesOnly;
  $('query').value = '';
  $('period').value = '';
  render();
};

$('random').onclick = () => {
  const cards = $('list').children;
  const card = cards[Math.floor(Math.random() * cards.length)];
  if (card) {
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'center' });
  }
};

$('query').oninput = render;
$('period').onchange = render;
$('date').onchange = loadDay;

const today = new Date();
const month = String(today.getMonth() + 1).padStart(2, '0');
const day = String(today.getDate()).padStart(2, '0');
$('date').value = [today.getFullYear(), month, day].join('-');
loadDay();
