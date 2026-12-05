import React, { useState, useEffect, useCallback } from 'react';
import {
  addRepo,
  getRepos,
  removeRepo,
  loadAllPlugins,
  refreshAllRepos,
  getInstalled,
  installExtension,
  removeExtension,
} from '../services/extensionService';

export default function ExtensionsPage() {
  const [repos, setRepos] = useState(() => getRepos());
  const [plugins, setPlugins] = useState(() => loadAllPlugins());
  const [installed, setInstalled] = useState(() => getInstalled());
  const [repoUrl, setRepoUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setPlugins(await refreshAllRepos());
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setPlugins(loadAllPlugins());
    setInstalled(getInstalled());
  }, []);

  const handleAddRepo = async (e) => {
    e.preventDefault();
    if (!repoUrl.trim()) return;
    setLoading(true);
    try {
      const updated = await addRepo(repoUrl);
      setRepos(updated);
      setPlugins(loadAllPlugins());
      setRepoUrl('');
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveRepo = (url) => {
    const updated = removeRepo(url);
    setRepos(updated);
    setPlugins(loadAllPlugins());
  };

  const handleInstall = (ext) => {
    setInstalled(installExtension(ext));
  };

  const handleUninstall = (id) => {
    setInstalled(removeExtension(id));
  };

  const isInstalled = (id) => installed.some((item) => item.id === id);

  return (
    <div style={{ padding: '16px', color: '#fff' }}>
      <h2>Extensions</h2>

      <form onSubmit={handleAddRepo} style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
        <input
          type="text"
          value={repoUrl}
          onChange={(e) => setRepoUrl(e.target.value)}
          placeholder="Repository manifest URL"
          style={{ flex: 1, padding: '8px' }}
        />
        <button type="submit" disabled={loading}>Add</button>
        <button type="button" onClick={refresh} disabled={loading}>Refresh</button>
      </form>

      {loading && <p>Loading...</p>}
      {error && <p style={{ color: '#f87171' }}>{error}</p>}

      <h3>Repositories ({repos.length})</h3>
      {repos.map((r) => (
        <div key={r.url} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <div>
            <strong>{r.name}</strong>
            <div style={{ fontSize: '12px', opacity: 0.75 }}>{r.url}</div>
          </div>
          <button type="button" onClick={() => handleRemoveRepo(r.url)}>Remove</button>
        </div>
      ))}

      <h3>Available Add-ons ({plugins.length})</h3>
      {plugins.map((p) => (
        <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <div>
            <strong>{p.name}</strong> ({p.lang})
            <div style={{ fontSize: '12px', opacity: 0.8 }}>{p.description}</div>
          </div>
          {isInstalled(p.id) ? (
            <button type="button" onClick={() => handleUninstall(p.id)}>Remove</button>
          ) : (
            <button type="button" onClick={() => handleInstall(p)}>Install</button>
          )}
        </div>
      ))}
    </div>
  );
}
