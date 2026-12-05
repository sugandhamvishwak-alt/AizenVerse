import { getInstalled } from '../extensionService';
import { createJsonAdapterProvider } from './jsonAdapterProvider';

// Keep any existing built-in provider imports here if needed
const BUILTIN_PROVIDERS = [];

export function getAllProviders() {
  const installedPlugins = getInstalled().filter(
    (ext) => ext && (ext.apiBaseUrl || ext.apiBase)
  );
  const dynamicProviders = installedPlugins.map(createJsonAdapterProvider);
  return [...dynamicProviders, ...BUILTIN_PROVIDERS];
}

export function getActiveProvider(preferredId) {
  const providers = getAllProviders();
  if (preferredId) {
    const match = providers.find((p) => p.id === preferredId);
    if (match) return match;
  }
  return providers[0] || null;
}

export const ALL_PROVIDERS = getAllProviders();
