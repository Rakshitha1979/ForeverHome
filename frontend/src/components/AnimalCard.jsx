import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from './StatusBadge';
import { MapPinIcon, PawIcon, ArrowRightIcon, HeartIcon } from './Icons';

const TILTS = ['-1.8deg', '1.4deg', '-1deg', '1.8deg', '-1.4deg', '1deg'];

function getTiltForAnimal(id = '') {
  let sum = 0;
  for (let i = 0; i < id.length; i += 1) {
    sum += id.charCodeAt(i);
  }
  return TILTS[sum % TILTS.length];
}

export default function AnimalCard({ animal, footerActions, hideAvailableTag = false }) {
  const [imgError, setImgError] = useState(false);
  const [popped, setPopped] = useState(false);
  const { isAuthenticated, user, isFavorite, toggleFavorite, showToast } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const imageUrl = getImageUrl(animal.image);
  const shortDesc =
    animal.description && animal.description.length > 92
      ? `${animal.description.slice(0, 92)}...`
      : animal.description;

  const showStatusTag = !hideAvailableTag || animal.status !== 'Available';
  const speciesTagClass = `tag-${(animal.species || 'other').toLowerCase()}`;
  const showHeart = !user || user.role === 'applicant';
  const favorited = isAuthenticated && user?.role === 'applicant' && isFavorite(animal._id);

  const handleHeartClick = () => {
    if (!isAuthenticated) {
      showToast('Please log in as an adopter to save favourites.', 'info');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    setPopped(true);
    setTimeout(() => setPopped(false), 360);
    toggleFavorite(animal._id);
  };

  const handleApplyClick = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/apply/${animal._id}` } });
    } else {
      navigate(`/apply/${animal._id}`);
    }
  };

  return (
    <article
      className="polaroid-card"
      style={{ '--tilt': getTiltForAnimal(animal._id || animal.name) }}
    >
      <div className="polaroid-photo-wrap">
        {imageUrl && !imgError ? (
          <img
            src={imageUrl}
            alt={`${animal.name}, ${animal.breed || animal.species}`}
            className="polaroid-photo"
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
          />
        ) : (
          <div style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
            <PawIcon size={42} />
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginTop: '0.25rem' }}>
              {animal.species}
            </div>
          </div>
        )}

        {showHeart && (
          <button
            type="button"
            className={`heart-btn ${favorited ? 'active' : ''} ${popped ? 'popped' : ''}`}
            aria-label={favorited ? `Remove ${animal.name} from favourites` : `Add ${animal.name} to favourites`}
            onClick={handleHeartClick}
          >
            <HeartIcon filled={favorited} size={18} />
          </button>
        )}

        {showStatusTag && (
          <div className="polaroid-tag-float">
            <StatusBadge status={animal.status} />
          </div>
        )}
      </div>

      <div className="polaroid-caption">
        <div className="polaroid-name-row">
          <h3 className="polaroid-name">{animal.name}</h3>
          <span className="polaroid-breed">{animal.breed || 'Unknown'}</span>
        </div>

        <div className="polaroid-tags-row">
          <span className={`collar-tag ${speciesTagClass}`}>{animal.species}</span>
          <span className="collar-tag tag-blush">{animal.gender}</span>
          <span className="collar-tag tag-marigold">
            {animal.age} {animal.age === 1 ? 'yr' : 'yrs'}
          </span>
        </div>

        <div className="polaroid-location">
          <MapPinIcon size={14} />
          <span>{animal.location}</span>
        </div>

        <p className="polaroid-desc">{shortDesc}</p>

        <div className="polaroid-actions">
          {footerActions ? (
            footerActions
          ) : (
            <>
              <Link to={`/animals/${animal._id}`} className="btn btn-ghost btn-sm">
                View Story
              </Link>
              {animal.status === 'Available' && (!user || user.role === 'applicant') && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleApplyClick}
                >
                  Apply <ArrowRightIcon size={14} />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
