import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { getActiveProvider } from '../services/providers';

export default function DetailsScreen() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const stateItem = location.state?.item || null;
  const providerId = location.state?.providerId || stateItem?.providerId || null;

  const [details, setDetails] = useState(stateItem);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDetails() {
      const provider = getActiveProvider(providerId);
      if (!provider || typeof provider.getDetails !== 'function') {
        setError('No active provider available to load details.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');
      try {
        const data = await provider.getDetails(id);
        if (active && data) {
          setDetails(data);
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load details.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDetails();
    return () => {
      active = false;
    };
  }, [id, providerId]);

  const handleWatchEpisode = (episode) => {
    navigate(`/watch/${encodeURIComponent(episode.id)}`, {
      state: {
        episode,
        anime: details,
        providerId: details?.providerId || providerId,
      },
    });
  };

  if (loading && !details) {
    return <div style={{ padding: '16px', color: '#fff' }}>Loading details...</div>;
  }

  return (
    <div style={{ padding: '16px', color: '#fff' }}>
      <button type="button" onClick={() => navigate(-1)} style={{ marginBottom: '12px' }}>
        Back
      </button>

      {error && <p style={{ color: '#f87171' }}>{error}</p>}

      {details && (
        <>
          <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
            {details.poster && (
              <img
                src={details.poster}
                alt={details.title}
                style={{ width: '130px', borderRadius: '8px', objectFit: 'cover' }}
              />
            )}
            <div>
              <h2 style={{ marginTop: 0 }}>{details.title}</h2>
              <p style={{ fontSize: '13px', opacity: 0.85 }}>{details.description}</p>
            </div>
          </div>

          <h3>Episodes</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {(details.episodes || []).map((ep) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => handleWatchEpisode(ep)}
                style={{
                  textAlign: 'left',
                  padding: '10px',
                  background: '#1e1e2e',
                  color: '#fff',
                  border: '1px solid #333',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                {ep.title || `Episode ${ep.number}`}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
