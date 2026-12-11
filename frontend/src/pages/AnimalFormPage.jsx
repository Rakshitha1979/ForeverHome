import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest, getImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

function toDateInputValue(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

export default function AnimalFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    species: 'Dog',
    breed: '',
    age: '',
    gender: 'Male',
    location: '',
    description: '',
    health_vaccinationStatus: 'Unknown',
    health_sterilized: 'Unknown',
    health_dewormed: 'Unknown',
    health_medicalConditions: '',
    health_lastVaccinationDate: '',
    health_nextVaccinationDate: '',
    matching_energyLevel: 'Unknown',
    matching_suitableHome: 'Unknown',
    matching_beginnerFriendly: 'Unknown',
  });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    let ignore = false;

    apiRequest(`/api/animals/${id}`)
      .then((animal) => {
        if (ignore) return;
        setFormData({
          name: animal.name || '',
          species: animal.species || 'Dog',
          breed: animal.breed || '',
          age: animal.age !== undefined ? String(animal.age) : '',
          gender: animal.gender || 'Male',
          location: animal.location || '',
          description: animal.description || '',
          health_vaccinationStatus: animal.health?.vaccinationStatus || 'Unknown',
          health_sterilized: animal.health?.sterilized || 'Unknown',
          health_dewormed: animal.health?.dewormed || 'Unknown',
          health_medicalConditions: animal.health?.medicalConditions || '',
          health_lastVaccinationDate: toDateInputValue(animal.health?.lastVaccinationDate),
          health_nextVaccinationDate: toDateInputValue(animal.health?.nextVaccinationDate),
          matching_energyLevel: animal.matching?.energyLevel || 'Unknown',
          matching_suitableHome: animal.matching?.suitableHome || 'Unknown',
          matching_beginnerFriendly: animal.matching?.beginnerFriendly || 'Unknown',
        });
        if (animal.image) {
          setPreviewUrl(getImageUrl(animal.image));
        }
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
  }, [id, isEdit]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleImageChange = (e) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Please select a valid image file (JPEG, PNG, WEBP, or GIF).');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Image size must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }

    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (
      !formData.name.trim() ||
      !formData.species ||
      formData.age === '' ||
      !formData.gender ||
      !formData.location.trim() ||
      !formData.description.trim()
    ) {
      setError('Please fill in all required fields.');
      return;
    }

    const numericAge = Number(formData.age);
    if (Number.isNaN(numericAge) || numericAge < 0) {
      setError('Age must be a valid non-negative number.');
      return;
    }

    if (formData.health_lastVaccinationDate && formData.health_nextVaccinationDate) {
      if (new Date(formData.health_nextVaccinationDate) <= new Date(formData.health_lastVaccinationDate)) {
        setError('Next vaccination date must be after the last vaccination date.');
        return;
      }
    }

    const payload = new FormData();
    payload.append('name', formData.name.trim());
    payload.append('species', formData.species);
    payload.append('breed', formData.breed.trim() || 'Unknown');
    payload.append('age', String(numericAge));
    payload.append('gender', formData.gender);
    payload.append('location', formData.location.trim());
    payload.append('description', formData.description.trim());

    payload.append('health_vaccinationStatus', formData.health_vaccinationStatus);
    payload.append('health_sterilized', formData.health_sterilized);
    payload.append('health_dewormed', formData.health_dewormed);
    payload.append('health_medicalConditions', formData.health_medicalConditions.trim());
    if (formData.health_lastVaccinationDate) {
      payload.append('health_lastVaccinationDate', formData.health_lastVaccinationDate);
    }
    if (formData.health_nextVaccinationDate) {
      payload.append('health_nextVaccinationDate', formData.health_nextVaccinationDate);
    }

    payload.append('matching_energyLevel', formData.matching_energyLevel);
    payload.append('matching_suitableHome', formData.matching_suitableHome);
    payload.append('matching_beginnerFriendly', formData.matching_beginnerFriendly);

    if (imageFile) {
      payload.append('image', imageFile);
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        await apiRequest(`/api/animals/${id}`, {
          method: 'PUT',
          body: payload,
        });
        showToast('Animal listing updated!', 'success');
      } else {
        await apiRequest('/api/animals', {
          method: 'POST',
          body: payload,
        });
        showToast('Animal listing added!', 'success');
      }
      navigate('/shelter-dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader text="Loading animal details..." />;

  return (
    <div className="container">
      <div className="form-card form-card-wide">
        <Link
          to="/shelter-dashboard"
          className="btn btn-ghost btn-sm"
          style={{ marginBottom: '1rem' }}
        >
          ← Back to Shelter Dashboard
        </Link>

        <h1 style={{ marginBottom: '0.35rem' }}>
          {isEdit ? 'Edit Animal' : 'Add New'}{' '}
          <span className="highlight-word">Listing</span>
        </h1>
        <p style={{ color: 'var(--ink-soft)', marginBottom: '1.5rem' }}>
          Provide accurate details so potential adopters and fosters can find the right match.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name" className="form-label">
                Pet Name *
              </label>
              <input
                id="name"
                name="name"
                type="text"
                className="form-control"
                placeholder="e.g. Bruno"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="species" className="form-label">
                Species *
              </label>
              <select
                id="species"
                name="species"
                className="form-control"
                value={formData.species}
                onChange={handleChange}
              >
                <option value="Dog">Dog</option>
                <option value="Cat">Cat</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="breed" className="form-label">
                Breed
              </label>
              <input
                id="breed"
                name="breed"
                type="text"
                className="form-control"
                placeholder="e.g. Indian Pariah (default: Unknown)"
                value={formData.breed}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="age" className="form-label">
                Age (Years) *
              </label>
              <input
                id="age"
                name="age"
                type="number"
                min="0"
                step="0.5"
                className="form-control"
                placeholder="e.g. 2"
                value={formData.age}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="gender" className="form-label">
                Gender *
              </label>
              <select
                id="gender"
                name="gender"
                className="form-control"
                value={formData.gender}
                onChange={handleChange}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="location" className="form-label">
                Location *
              </label>
              <input
                id="location"
                name="location"
                type="text"
                className="form-control"
                placeholder="e.g. Bengaluru, Karnataka"
                value={formData.location}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="description" className="form-label">
              Description *
            </label>
            <textarea
              id="description"
              name="description"
              className="form-control"
              placeholder="Share personality traits, vaccination status, and ideal home environment..."
              value={formData.description}
              onChange={handleChange}
              required
            />
          </div>

          {/* Health Information Section */}
          <h3 className="form-section-title">Health Information</h3>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="health_vaccinationStatus" className="form-label">
                Vaccination Status
              </label>
              <select
                id="health_vaccinationStatus"
                name="health_vaccinationStatus"
                className="form-control"
                value={formData.health_vaccinationStatus}
                onChange={handleChange}
              >
                <option value="Unknown">Unknown</option>
                <option value="Fully Vaccinated">Fully Vaccinated</option>
                <option value="Partially Vaccinated">Partially Vaccinated</option>
                <option value="Not Vaccinated">Not Vaccinated</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="health_sterilized" className="form-label">
                Sterilized / Neutered
              </label>
              <select
                id="health_sterilized"
                name="health_sterilized"
                className="form-control"
                value={formData.health_sterilized}
                onChange={handleChange}
              >
                <option value="Unknown">Unknown</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="health_dewormed" className="form-label">
                Dewormed
              </label>
              <select
                id="health_dewormed"
                name="health_dewormed"
                className="form-control"
                value={formData.health_dewormed}
                onChange={handleChange}
              >
                <option value="Unknown">Unknown</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="health_lastVaccinationDate" className="form-label">
                Last Vaccination Date
              </label>
              <input
                id="health_lastVaccinationDate"
                name="health_lastVaccinationDate"
                type="date"
                className="form-control"
                value={formData.health_lastVaccinationDate}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="health_nextVaccinationDate" className="form-label">
                Next Vaccination Due
              </label>
              <input
                id="health_nextVaccinationDate"
                name="health_nextVaccinationDate"
                type="date"
                className="form-control"
                value={formData.health_nextVaccinationDate}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="health_medicalConditions" className="form-label">
                Medical Conditions / Notes
              </label>
              <textarea
                id="health_medicalConditions"
                name="health_medicalConditions"
                className="form-control"
                style={{ minHeight: '68px' }}
                placeholder="e.g. None reported, or special diet/care notes"
                value={formData.health_medicalConditions}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* Personality and Home Match Section */}
          <h3 className="form-section-title">Personality and Home Match</h3>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="matching_energyLevel" className="form-label">
                Energy Level
              </label>
              <select
                id="matching_energyLevel"
                name="matching_energyLevel"
                className="form-control"
                value={formData.matching_energyLevel}
                onChange={handleChange}
              >
                <option value="Unknown">Unknown</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="matching_suitableHome" className="form-label">
                Suitable Home
              </label>
              <select
                id="matching_suitableHome"
                name="matching_suitableHome"
                className="form-control"
                value={formData.matching_suitableHome}
                onChange={handleChange}
              >
                <option value="Unknown">Unknown</option>
                <option value="Apartment">Apartment</option>
                <option value="House">Independent House</option>
                <option value="Any">Any</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="matching_beginnerFriendly" className="form-label">
              Beginner-Friendly (First-time Owners)
            </label>
            <select
              id="matching_beginnerFriendly"
              name="matching_beginnerFriendly"
              className="form-control"
              value={formData.matching_beginnerFriendly}
              onChange={handleChange}
            >
              <option value="Unknown">Unknown</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="image" className="form-label">
              Pet Photo (Max 5 MB, JPEG/PNG/WEBP/GIF)
            </label>
            <input
              id="image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="form-control"
              onChange={handleImageChange}
            />
            {previewUrl && (
              <div className="image-preview-box">
                <img src={previewUrl} alt="Pet preview" />
              </div>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? isEdit
                ? 'Saving Changes...'
                : 'Publishing Listing...'
              : isEdit
              ? 'Save Changes'
              : 'Add Animal'}
          </button>
        </form>
      </div>
    </div>
  );
}
