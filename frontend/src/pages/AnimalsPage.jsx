import { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiRequest } from '../services/api';
import AnimalCard from '../components/AnimalCard';
import {
  DogIcon,
  CatIcon,
  SparklePetIcon,
  PawIcon,
  LostDogIllustration,
} from '../components/Icons';

export default function AnimalsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [species, setSpecies] = useState(searchParams.get('species') || 'All');
  const [gender, setGender] = useState(searchParams.get('gender') || 'All');
  const [locationFilter, setLocationFilter] = useState(searchParams.get('location') || '');

  const fetchAnimals = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/animals');
      setAnimals(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnimals();
  }, []);

  // Keep URL query params synced when filters change
  useEffect(() => {
    const next = new URLSearchParams();
    if (species !== 'All') next.set('species', species);
    if (gender !== 'All') next.set('gender', gender);
    if (locationFilter.trim()) next.set('location', locationFilter.trim());
    if (search.trim()) next.set('search', search.trim());
    setSearchParams(next, { replace: true });
  }, [species, gender, locationFilter, search, setSearchParams]);

  const filteredAnimals = useMemo(() => {
    return animals.filter((animal) => {
      const matchesSearch =
        !search.trim() ||
        animal.name.toLowerCase().includes(search.trim().toLowerCase()) ||
        (animal.breed || '').toLowerCase().includes(search.trim().toLowerCase());

      const matchesSpecies = species === 'All' || animal.species === species;
      const matchesGender = gender === 'All' || animal.gender === gender;
      const matchesLocation =
        !locationFilter.trim() ||
        animal.location.toLowerCase().includes(locationFilter.trim().toLowerCase());

      return matchesSearch && matchesSpecies && matchesGender && matchesLocation;
    });
  }, [animals, search, species, gender, locationFilter]);

  const resetFilters = () => {
    setSearch('');
    setSpecies('All');
    setGender('All');
    setLocationFilter('');
  };

  const activeChips = [];
  if (species !== 'All') {
    activeChips.push({ key: 'species', label: `Species: ${species}`, clear: () => setSpecies('All') });
  }
  if (gender !== 'All') {
    activeChips.push({ key: 'gender', label: `Gender: ${gender}`, clear: () => setGender('All') });
  }
  if (locationFilter.trim()) {
    activeChips.push({
      key: 'location',
      label: `City: ${locationFilter.trim()}`,
      clear: () => setLocationFilter(''),
    });
  }
  if (search.trim()) {
    activeChips.push({
      key: 'search',
      label: `Search: "${search.trim()}"`,
      clear: () => setSearch(''),
    });
  }

  return (
    <div className="container" style={{ paddingBottom: '4rem' }}>
      <div className="page-header">
        <div>
          <h1>
            Explore <span className="highlight-word">Available</span> Pets
          </h1>
          <p style={{ color: 'var(--ink-soft)' }}>
            Find your new best friend ready for adoption or foster care across India.
          </p>
        </div>
      </div>

      {/* Photo-led Filter Panel */}
      <div className="explore-filter-panel">
        <div className="species-pills-row" role="group" aria-label="Filter by species">
          {[
            { value: 'All', label: 'All Pets', Icon: PawIcon },
            { value: 'Dog', label: 'Dogs', Icon: DogIcon },
            { value: 'Cat', label: 'Cats', Icon: CatIcon },
            { value: 'Other', label: 'Other', Icon: SparklePetIcon },
          ].map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              className={`species-pill-btn ${species === value ? 'active' : ''}`}
              onClick={() => setSpecies(value)}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="filter-inputs-row">
          <input
            type="text"
            className="form-control"
            placeholder="Search by pet name or breed..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search by name or breed"
          />

          <select
            className="form-control"
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            aria-label="Filter by gender"
          >
            <option value="All">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>

          <input
            type="text"
            className="form-control"
            placeholder="e.g. Bengaluru, Karnataka"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            aria-label="Filter by location"
          />

          <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
            Reset
          </button>
        </div>
      </div>

      {/* Active Filter Chips & Results Count */}
      <div className="active-chips-row">
        <div className="chips-list">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              className="filter-chip"
              onClick={chip.clear}
              aria-label={`Remove ${chip.label} filter`}
            >
              <span>{chip.label}</span>
              <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
        {!loading && !error && (
          <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
            Showing {filteredAnimals.length} {filteredAnimals.length === 1 ? 'pet' : 'pets'}
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="cards-grid">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="skeleton-card">
              <div className="skeleton-box" style={{ height: '230px', marginBottom: '0.85rem' }} />
              <div className="skeleton-box" style={{ height: '24px', width: '60%', marginBottom: '0.5rem' }} />
              <div className="skeleton-box" style={{ height: '16px', width: '85%', marginBottom: '0.5rem' }} />
              <div className="skeleton-box" style={{ height: '36px', width: '100%' }} />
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
            onClick={fetchAnimals}
          >
            Retry
          </button>
        </div>
      ) : filteredAnimals.length === 0 ? (
        <div className="empty-state">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
            <LostDogIllustration />
          </div>
          <h3>No matching pets found</h3>
          <p style={{ marginBottom: '1rem' }}>
            Try clearing a filter or searching for another city.
          </p>
          <button type="button" className="btn btn-outline btn-sm" onClick={resetFilters}>
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="cards-grid">
          {filteredAnimals.map((animal) => (
            <AnimalCard key={animal._id} animal={animal} hideAvailableTag />
          ))}
        </div>
      )}
    </div>
  );
}
