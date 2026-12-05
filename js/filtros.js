//Búsqueda, filtrado y ordenamiento.
function centuryOf(year) {
  if (year == null) return null;
  return Math.sign(year) * Math.ceil(Math.abs(year) / 100);
}

function searchableText(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function availableCenturies(entries) {
  const centuries = entries.map(entry => centuryOf(entry.year));
  return [...new Set(centuries.filter(century => century !== null))].sort((a, b) => a - b);
}

export function filterEntries(entries, period, query) {
  const search = searchableText(query.trim());
  return entries.filter(entry => {
    const matchesPeriod = !period || centuryOf(entry.year) === Number(period);
    return matchesPeriod && searchableText(entry.text).includes(search);
  }).sort((first, second) => (first.year ?? Infinity) - (second.year ?? Infinity));
}
