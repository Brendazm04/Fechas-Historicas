function century(year) {return year == null ? null : year > 0 ? Math.ceil(year/100) : -Math.ceil(Math.abs(year)/100)}
function fold(text) {return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}

export function availableCenturies(entries) {
  const centuries = entries.map(entry => century(entry.year)).filter(value => value !== null);
  return [...new Set(centuries)].sort((a, b) => a - b);
}

export function filterEntries(entries, period, query) {
  const search = fold(query.trim());
  return entries.filter(entry => {
    const matchesPeriod = !period || String(century(entry.year)) === period;
    return matchesPeriod && fold(entry.text).includes(search);
  }).sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity));
}
