import { getInstalled } from './extensionService';

export function getInstalledCatalogs() {
  return getInstalled().filter((ext) => ext && (ext.apiBaseUrl || ext.apiBase));
}

export async function searchAnimeFromInstalled(query) {
  const catalogs = getInstalledCatalogs();
  if (catalogs.length === 0) {
    throw new Error('No catalog extensions installed. Install one in Extensions first.');
  }

  const active = catalogs[0];
  const baseUrl = (active.apiBaseUrl || active.apiBase).replace(/\/$/, '');
  const endpoint = `${baseUrl}/anime?q=${encodeURIComponent(query)}&limit=15`;
  const res = await fetch(endpoint);

  if (!res.ok) {
    throw new Error(`Catalog API error: HTTP ${res.status}`);
  }

  const json = await res.json();
  const list = Array.isArray(json?.data) ? json.data : [];

  return list.map((item) => ({
    id: item.mal_id,
    title: item.title_english || item.title,
    image: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || '',
    episodes: item.episodes || '?',
    score: item.score || 'N/A',
    synopsis: item.synopsis || '',
    trailerUrl: item.trailer?.embed_url || item.trailer?.url || '',
  }));
}
