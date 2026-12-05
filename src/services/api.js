import { getActiveProvider } from './providers';

export async function searchAnime(query, providerId = null) {
  const provider = getActiveProvider(providerId);
  if (!provider || typeof provider.search !== 'function') {
    throw new Error('No active anime provider installed. Go to Extensions and install one.');
  }
  return await provider.search(query);
}

export async function getAnimeDetails(id, providerId = null) {
  const provider = getActiveProvider(providerId);
  if (!provider || typeof provider.getDetails !== 'function') {
    throw new Error('No active anime provider found for details.');
  }
  return await provider.getDetails(id);
}

export async function getStreamUrl(episodeId, providerId = null, fallbackUrl = '') {
  const provider = getActiveProvider(providerId);
  if (!provider || typeof provider.getStreamUrl !== 'function') {
    return fallbackUrl || '';
  }
  return await provider.getStreamUrl(episodeId, fallbackUrl);
}
