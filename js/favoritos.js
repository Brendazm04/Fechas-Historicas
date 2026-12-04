import { categories } from './api.js';

const storageKey = 'almanaque.favoritos';

export function readFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(stored)) {
      return stored.filter(item => item && typeof item.text === 'string' && Object.hasOwn(categories, item.category));
    }
  } catch {
    // El almacenamiento puede estar bloqueado o contener datos dañados.
  }
  return [];
}

export function toggleFavorite(favorites, entry) {
  const saved = favorites.some(item => item.id === entry.id);
  const updated = saved ? favorites.filter(item => item.id !== entry.id) : [...favorites, entry];
  try {
    localStorage.setItem(storageKey, JSON.stringify(updated));
    return { updated, persisted: true };
  } catch {
    return { updated, persisted: false };
  }
}
