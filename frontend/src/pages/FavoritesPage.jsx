import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AnimalCard from '../components/AnimalCard';
import { ArrowRightIcon, LostDogIllustration } from '../components/Icons';

export default function FavoritesPage() {
  const { favoriteIds, toggleFavorite } = useAuth();
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchFavorites = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/favorites');
      setAnimals(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  // Keep list in sync when user un-hearts a card directly
  const visibleAnimals = animals.filter((a) => favoriteIds.has(a._id));

  return (
    <div className="container" style={{ paddingBottom: '4rem' }}>
      <div className="page-header">
        <div>
          <h1>
            My <span className="highlight-word">Favourites</span>
          </h1>
          <p style={{ color: 'var(--ink-soft)' }}>
            Pets you have saved while looking for your perfect match.
          </p>
        </div>
        <Link to="/animals" className="btn btn-outline btn-sm">
          Explore More Pets <ArrowRightIcon size={14} />
        </Link>
      </div>

      {loading ? (
        <div className="cards-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton-card">
              <div className="skeleton-box" style={{ height: '230px', marginBottom: '0.85rem' }} />
              <div className="skeleton-box" style={{ height: '24px', width: '55%', marginBottom: '0.5rem' }} />
              <div className="skeleton-box" style={{ height: '16px', width: '80%' }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="alert alert-error">
          {error}{' '}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ marginLeft: '0.75rem' }}
            onClick={fetchFavorites}
          >
            Retry
          </button>
        </div>
      ) : visibleAnimals.length === 0 ? (
        <div className="empty-state">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
            <LostDogIllustration />
          </div>
          <h3>No favourites saved yet</h3>
          <p style={{ marginBottom: '1rem' }}>
            Tap the heart icon on any pet card to keep track of companions you love.
          </p>
          <Link to="/animals" className="btn btn-primary btn-sm">
            Explore Pets <ArrowRightIcon size={14} />
          </Link>
        </div>
      ) : (
        <div className="cards-grid">
          {visibleAnimals.map((animal) => (
            <AnimalCard
              key={animal._id}
              animal={animal}
              hideAvailableTag
              footerActions={
                <>
                  <Link to={`/animals/${animal._id}`} className="btn btn-ghost btn-sm">
                    View Story
                  </Link>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => toggleFavorite(animal._id)}
                  >
                    Remove
                  </button>
                </>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
