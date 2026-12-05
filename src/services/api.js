import { getActiveProvider } from './providers';

export async function getStreamUrl(episodeId, providerId = null, fallbackUrl = '') {
  const provider = getActiveProvider(providerId);
  if (!provider || typeof provider.getStreamUrl !== 'function') {
    return fallbackUrl || '';
  }
  return await provider.getStreamUrl(episodeId, fallbackUrl);
}
