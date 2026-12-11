import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest, getImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import Loader from '../components/Loader';
import VisitBookingForm from '../components/VisitBookingForm';
import { MapPinIcon, PhoneIcon, ArrowRightIcon, PawIcon } from '../components/Icons';

function formatISTDate(dateVal) {
  if (!dateVal) return 'Not provided';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return 'Not provided';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

function displayField(val) {
  if (!val || val === 'Unknown') return 'Not provided';
  return val;
}

export default function AnimalDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [animal, setAnimal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgError, setImgError] = useState(false);
  const [showVisitForm, setShowVisitForm] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    apiRequest(`/api/animals/${id}`)
      .then((data) => {
        if (!ignore) setAnimal(data);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  const handleApply = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/apply/${id}` } });
    } else {
      navigate(`/apply/${id}`);
    }
  };

  if (loading) return <Loader text="Loading pet story..." />;

  if (error || !animal) {
    return (
      <div className="container" style={{ padding: '3rem 1.25rem' }}>
        <div className="alert alert-error">{error || 'Animal not found.'}</div>
        <Link to="/animals" className="btn btn-ghost btn-sm">
          ← Back to Explore Pets
        </Link>
      </div>
    );
  }

  const imageUrl = getImageUrl(animal.image);
  const canApply = animal.status === 'Available' && (!user || user.role === 'applicant');
  const telHref = animal.shelter?.phone ? `tel:${animal.shelter.phone.replace(/\s+/g, '')}` : '';

  const health = animal.health || {};
  const isHealthIncomplete =
    !health.vaccinationStatus ||
    health.vaccinationStatus === 'Unknown' ||
    !health.sterilized ||
    health.sterilized === 'Unknown' ||
    !health.dewormed ||
    health.dewormed === 'Unknown' ||
    !health.lastVaccinationDate;

  return (
    <div className="container" style={{ paddingBottom: '4.5rem' }}>
      <div style={{ marginTop: '1.5rem' }}>
        <Link to="/animals" className="btn btn-ghost btn-sm">
          ← Back to Explore Pets
        </Link>
      </div>

      <div className="detail-grid">
        <div className="detail-polaroid">
          {imageUrl && !imgError ? (
            <img
              src={imageUrl}
              alt={`${animal.name}, ${animal.breed || animal.species}`}
              onError={() => setImgError(true)}
            />
          ) : (
            <div style={{ padding: '5rem 1rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
              <PawIcon size={56} />
              <p style={{ marginTop: '0.5rem' }}>No photo provided</p>
            </div>
          )}
          <div className="detail-polaroid-caption">{animal.name}</div>
        </div>

        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.85rem', marginBottom: '0.75rem' }}>
            <h1 style={{ fontSize: 'clamp(2rem, 4vw, 2.75rem)' }}>{animal.name}</h1>
            <StatusBadge status={animal.status} />
          </div>

          <div className="polaroid-tags-row" style={{ marginBottom: '1.25rem' }}>
            <span className={`collar-tag tag-${(animal.species || 'other').toLowerCase()}`}>
              {animal.species}
            </span>
            <span className="collar-tag tag-blush">{animal.breed || 'Unknown'}</span>
            <span className="collar-tag tag-blush">{animal.gender}</span>
            <span className="collar-tag tag-marigold">
              {animal.age} {animal.age === 1 ? 'year' : 'years'} old
            </span>
            <span className="collar-tag tag-forest">
              <MapPinIcon size={12} /> {animal.location}
            </span>
          </div>

          <h2 style={{ fontSize: '1.35rem', marginBottom: '0.45rem' }}>About {animal.name}</h2>
          <p style={{ color: 'var(--ink-soft)', whiteSpace: 'pre-line', fontSize: '1rem' }}>
            {animal.description}
          </p>

          {/* Health Record Card */}
          <div className="health-record-card">
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.6rem' }}>Health Record</h3>

            <div className="polaroid-tags-row" style={{ marginBottom: '0.85rem' }}>
              {health.vaccinationStatus === 'Fully Vaccinated' && (
                <span className="collar-tag tag-forest">Fully Vaccinated</span>
              )}
              {health.sterilized === 'Yes' && (
                <span className="collar-tag tag-forest">Sterilized</span>
              )}
              {health.dewormed === 'Yes' && (
                <span className="collar-tag tag-marigold">Dewormed</span>
              )}
            </div>

            {isHealthIncomplete && (
              <div className="health-notice">
                Health information has not been fully provided by the shelter; please confirm with
                them before applying.
              </div>
            )}

            <div className="health-grid">
              <div>
                <span className="health-label">Vaccination</span>
                <strong>{displayField(health.vaccinationStatus)}</strong>
              </div>
              <div>
                <span className="health-label">Sterilized</span>
                <strong>{displayField(health.sterilized)}</strong>
              </div>
              <div>
                <span className="health-label">Dewormed</span>
                <strong>{displayField(health.dewormed)}</strong>
              </div>
              <div>
                <span className="health-label">Last Vaccination</span>
                <strong>{formatISTDate(health.lastVaccinationDate)}</strong>
              </div>
              <div>
                <span className="health-label">Next Vaccination</span>
                <strong>{formatISTDate(health.nextVaccinationDate)}</strong>
              </div>
              <div>
                <span className="health-label">Medical Notes</span>
                <strong>
                  {health.medicalConditions && health.medicalConditions.trim()
                    ? health.medicalConditions
                    : 'Not provided'}
                </strong>
              </div>
            </div>

            {health.nextVaccinationDate && (
              <p className="health-upcoming-note">
                Upcoming vaccination due on <strong>{formatISTDate(health.nextVaccinationDate)}</strong>.
              </p>
            )}
          </div>

          {animal.shelter && (
            <div className="shelter-card">
              <h3 style={{ fontSize: '1.15rem', marginBottom: '0.35rem' }}>
                Cared for by {animal.shelter.name}
              </h3>
              {animal.shelter.address && (
                <p style={{ fontSize: '0.92rem', color: 'var(--ink-soft)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <MapPinIcon size={15} />
                  <span>{animal.shelter.address}</span>
                </p>
              )}
              {animal.shelter.email && (
                <p style={{ fontSize: '0.92rem', color: 'var(--ink-soft)', marginTop: '0.25rem' }}>
                  Email: {animal.shelter.email}
                </p>
              )}
              {animal.shelter.phone && (
                <a href={telHref} className="phone-link">
                  <PhoneIcon size={16} />
                  <span>{animal.shelter.phone}</span>
                </a>
              )}
            </div>
          )}

          {canApply && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <button type="button" className="btn btn-primary" onClick={handleApply}>
                Apply to Adopt or Foster {animal.name} <ArrowRightIcon size={16} />
              </button>
              {isAuthenticated && user?.role === 'applicant' && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowVisitForm((prev) => !prev)}
                >
                  {showVisitForm ? 'Hide Visit Form' : 'Schedule a Visit'}
                </button>
              )}
            </div>
          )}

          {showVisitForm && isAuthenticated && user?.role === 'applicant' && animal.status === 'Available' && (
            <VisitBookingForm
              animalId={animal._id}
              animalName={animal.name}
              onSuccess={() => setShowVisitForm(false)}
              onCancel={() => setShowVisitForm(false)}
            />
          )}
        </div>
      </div>

      {canApply && (
        <div className="sticky-mobile-apply">
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%' }}
            onClick={handleApply}
          >
            Apply to Adopt or Foster {animal.name} <ArrowRightIcon size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
