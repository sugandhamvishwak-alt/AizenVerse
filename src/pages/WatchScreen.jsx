import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { getStreamUrl } from '../services/api';

export default function WatchScreen() {
  const { episodeId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const episode = location.state?.episode || {};
  const anime = location.state?.anime || {};
  const providerId = location.state?.providerId || anime?.providerId || null;

  const [streamUrl, setStreamUrl] = useState(episode.streamUrl || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function resolveStream() {
      setLoading(true);
      setError('');
      try {
        const url = await getStreamUrl(episodeId, providerId, episode.streamUrl || '');
        if (active) {
          setStreamUrl(url);
          if (!url) {
            setError('No playable stream URL returned by this add-on.');
          }
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load stream.');
      } finally {
        if (active) setLoading(false);
      }
    }

    resolveStream();
    return () => {
      active = false;
    };
  }, [episodeId, providerId, episode.streamUrl]);

  const isEmbed = streamUrl.includes('youtube.com/embed') || streamUrl.includes('player');

  return (
    <div style={{ padding: '16px', color: '#fff' }}>
      <button type="button" onClick={() => navigate(-1)} style={{ marginBottom: '12px' }}>
        Back
      </button>

      <h2>{anime.title || 'Now Playing'}</h2>
      <p style={{ opacity: 0.8 }}>{episode.title || `Episode ${episodeId}`}</p>

      {loading && <p>Loading stream...</p>}
      {error && <p style={{ color: '#f87171' }}>{error}</p>}

      {!loading && streamUrl && (
        <div style={{ marginTop: '12px' }}>
          {isEmbed ? (
            <iframe
              src={streamUrl}
              title={episode.title || 'Video Player'}
              style={{ width: '100%', height: '240px', border: 'none', borderRadius: '8px' }}
              allowFullScreen
            />
          ) : (
            <video
              src={streamUrl}
              controls
              autoPlay
              style={{ width: '100%', borderRadius: '8px', background: '#000' }}
            />
          )}
        </div>
      )}
    </div>
  );
}
