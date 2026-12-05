export function createJsonAdapterProvider(plugin) {
  const baseUrl = (plugin.apiBaseUrl || plugin.apiBase || '').replace(/\/$/, '');

  return {
    id: plugin.id,
    name: plugin.name,
    lang: plugin.lang || 'en',
    isExtension: true,

    async search(query) {
      if (!baseUrl) return [];
      // Supports standard Jikan v4 (/anime?q=) or custom authorized-json-v1 (/search?q=)
      const isJikan = baseUrl.includes('jikan.moe');
      const url = isJikan
        ? `${baseUrl}/anime?q=${encodeURIComponent(query)}&limit=15`
        : `${baseUrl}/search?q=${encodeURIComponent(query)}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error(`Search failed: HTTP ${res.status}`);
      const json = await res.json();
      const items = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];

      return items.map((item) => ({
        id: String(item.mal_id || item.id),
        title: item.title_english || item.title || item.name || 'Untitled',
        poster: item.images?.jpg?.large_image_url || item.poster || item.image || '',
        description: item.synopsis || item.description || '',
        episodes: item.episodes || [],
        providerId: plugin.id,
      }));
    },

    async getDetails(id) {
      if (!baseUrl) return null;
      const isJikan = baseUrl.includes('jikan.moe');
      const url = isJikan
        ? `${baseUrl}/anime/${encodeURIComponent(id)}/full`
        : `${baseUrl}/details/${encodeURIComponent(id)}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error(`Details failed: HTTP ${res.status}`);
      const json = await res.json();
      const data = json?.data || json;

      return {
        id: String(data.mal_id || data.id || id),
        title: data.title_english || data.title || data.name || 'Untitled',
        poster: data.images?.jpg?.large_image_url || data.poster || data.image || '',
        description: data.synopsis || data.description || '',
        trailerUrl: data.trailer?.embed_url || data.trailer?.url || '',
        episodes: Array.isArray(data.episodes)
          ? data.episodes
          : Array.from({ length: Number(data.episodes) || 1 }, (_, i) => ({
              id: `${id}-ep-${i + 1}`,
              number: i + 1,
              title: `Episode ${i + 1}`,
              streamUrl: data.trailer?.embed_url || '',
            })),
        providerId: plugin.id,
      };
    },

    async getStreamUrl(episodeId, fallbackUrl = '') {
      if (!baseUrl || baseUrl.includes('jikan.moe')) {
        return fallbackUrl || '';
      }
      const res = await fetch(`${baseUrl}/watch/${encodeURIComponent(episodeId)}`);
      if (!res.ok) return fallbackUrl || '';
      const json = await res.json();
      return json?.streamUrl || json?.url || fallbackUrl || '';
    },
  };
}
