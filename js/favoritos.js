//Gestión de favoritos mediante LocalStorage.
import { categories } from './api.js';

const storageKey = 'almanaque.favoritos';

function isStoredEntry(entry) {
  return typeof entry?.id === 'string'
    && typeof entry.text === 'string'
    && typeof entry.key === 'string'
    && /^\d{2}\/\d{2}$/.test(entry.key)
    && Object.hasOwn(categories, entry.category);
}

export function readFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(stored) ? stored.filter(isStoredEntry) : [];
  } catch {
    // Algunos navegadores bloquean el almacenamiento incluso al leerlo.
    return [];
  }
}

export function toggleFavorite(favorites, entry) {
  const alreadySaved = favorites.some(favorite => favorite.id === entry.id);
  const updated = alreadySaved
    ? favorites.filter(favorite => favorite.id !== entry.id)
    : [...favorites, entry];

  try {
    localStorage.setItem(storageKey, JSON.stringify(updated));
    return { updated, persisted: true };
  } catch {
    return { updated, persisted: false };
  }
}
