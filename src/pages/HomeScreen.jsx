import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getActiveProvider, getAllProviders } from '../services/providers';

export default function HomeScreen() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const providers = getAllProviders();

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    const provider = getActiveProvider(selectedProviderId || null);
    if (!provider) {
      setError('No provider installed. Open Extensions and install an add-on first.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await provider.search(query.trim());
      setResults(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Search failed.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const openDetails = (item) => {
    navigate(`/details/${encodeURIComponent(item.id)}`, {
      state: {
        item,
        providerId: item.providerId || selectedProviderId || getActiveProvider()?.id,
      },
    });
  };

  return (
    <div style={{ padding: '16px', color: '#fff' }}>
      <h2>Search Anime</h2>

      {providers.length > 0 && (
        <div style={{ marginBottom: '10px' }}>
          <select
            value={selectedProviderId}
            onChange={(e) => setSelectedProviderId(e.target.value)}
            style={{ padding: '8px', width: '100%' }}
          >
            <option value="">Default Active Add-on ({providers[0]?.name})</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search anime title..."
          style={{ flex: 1, padding: '8px' }}
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && <p style={{ color: '#f87171' }}>{error}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '12px' }}>
        {results.map((item) => (
          <div
            key={`${item.providerId}-${item.id}`}
            onClick={() => openDetails(item)}
            style={{ cursor: 'pointer', background: '#1e1e2e', borderRadius: '8px', overflow: 'hidden' }}
          >
            {item.poster && (
              <img
                src={item.poster}
                alt={item.title}
                style={{ width: '100%', height: '200px', objectFit: 'cover' }}
              />
            )}
            <div style={{ padding: '8px', fontSize: '14px', fontWeight: 'bold' }}>{item.title}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
