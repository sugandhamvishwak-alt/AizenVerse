const REPOS_KEY = 'extension_repos';
const INSTALLED_KEY = 'installed_extensions';
const CACHE_KEY = 'extension_repo_cache';

function readJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function normalizeUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim();
  const blobMatch = trimmed.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i);
  if (blobMatch) {
    return `https://raw.githubusercontent.com/${blobMatch[1]}/${blobMatch[2]}/${blobMatch[3]}/${blobMatch[4]}`;
  }
  return trimmed;
}

async function fetchWithTimeout(targetUrl, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(targetUrl, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function getRepos() {
  return readJSON(REPOS_KEY, []);
}

export function getInstalled() {
  return readJSON(INSTALLED_KEY, []);
}

function validateManifest(manifest) {
  if (!manifest || manifest.schemaVersion !== 1) {
    throw new Error('Unsupported repository manifest. Expected schemaVersion: 1.');
  }

  if (typeof manifest.name !== 'string' || !manifest.name.trim()) {
    throw new Error('Repository manifest must include a name.');
  }

  if (!Array.isArray(manifest.plugins)) {
    throw new Error('Repository manifest must include a plugins array.');
  }

  for (const plugin of manifest.plugins) {
    if (
      !plugin ||
      typeof plugin.id !== 'string' ||
      typeof plugin.name !== 'string' ||
      typeof plugin.description !== 'string' ||
      typeof plugin.lang !== 'string'
    ) {
      throw new Error('Each add-on needs string fields: id, name, description, and lang.');
    }
  }

  return manifest;
}

async function fetchJson(targetUrl) {
  let parsedUrl;

  try {
    parsedUrl = new URL(targetUrl);
  } catch {
    throw new Error('Enter a valid repository manifest URL.');
  }

  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    throw new Error('Repository URLs must use HTTP or HTTPS.');
  }

  const response = await fetchWithTimeout(
    parsedUrl.href,
    {
      headers: { Accept: 'application/json' },
    },
    10000
  );

  if (!response.ok) {
    throw new Error(`Could not load repository: HTTP ${response.status}.`);
  }

  try {
    return await response.json();
  } catch {
    throw new Error('The repository URL did not return valid JSON.');
  }
}

async function fetchManifest(url) {
  const normalizedUrl = normalizeUrl(url);
  const manifest = await fetchJson(normalizedUrl);
  const validated = validateManifest(manifest);
  const allPlugins = [...validated.plugins];

  if (Array.isArray(validated.pluginLists)) {
    for (const listUrl of validated.pluginLists) {
      try {
        const listData = await fetchJson(normalizeUrl(listUrl));
        if (Array.isArray(listData)) {
          allPlugins.push(...listData);
        } else if (Array.isArray(listData?.plugins)) {
          allPlugins.push(...listData.plugins);
        }
      } catch (error) {
        console.warn('Failed fetching plugin list:', listUrl, error);
      }
    }
  }

  return {
    ...validated,
    plugins: allPlugins,
  };
}

export async function addRepo(inputUrl) {
  const url = normalizeUrl(inputUrl);
  const manifest = await fetchManifest(url);
  const repos = getRepos();

  if (repos.some((repo) => repo.url === url)) {
    throw new Error('This repository has already been added.');
  }

  const updatedRepos = [...repos, { url, name: manifest.name }];
  const cache = readJSON(CACHE_KEY, {});
  cache[url] = manifest.plugins;

  writeJSON(REPOS_KEY, updatedRepos);
  writeJSON(CACHE_KEY, cache);

  return updatedRepos;
}

export function removeRepo(url) {
  const repos = getRepos().filter((repo) => repo.url !== url);
  const cache = readJSON(CACHE_KEY, {});
  delete cache[url];

  writeJSON(REPOS_KEY, repos);
  writeJSON(CACHE_KEY, cache);

  return repos;
}

export async function refreshAllRepos() {
  const repos = getRepos();
  const cache = readJSON(CACHE_KEY, {});
  const errors = [];

  for (const repo of repos) {
    try {
      const manifest = await fetchManifest(repo.url);
      repo.name = manifest.name;
      cache[repo.url] = manifest.plugins;
    } catch (error) {
      errors.push(`${repo.name || repo.url}: ${error.message}`);
    }
  }

  writeJSON(REPOS_KEY, repos);
  writeJSON(CACHE_KEY, cache);

  if (errors.length && Object.keys(cache).length === 0) {
    throw new Error(errors.join(' '));
  }

  return Object.values(cache).flat();
}

export function loadAllPlugins() {
  const cache = readJSON(CACHE_KEY, {});
  return Object.values(cache).flat();
}

export function installExtension(extension) {
  const installed = getInstalled();

  if (!installed.some((item) => item.id === extension.id)) {
    installed.push(extension);
    writeJSON(INSTALLED_KEY, installed);
  }

  return getInstalled();
}

export function removeExtension(id) {
  const installed = getInstalled().filter((item) => item.id !== id);
  writeJSON(INSTALLED_KEY, installed);
  return installed;
}
