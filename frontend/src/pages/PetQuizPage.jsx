import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import AnimalCard from '../components/AnimalCard';
import Loader from '../components/Loader';
import { ArrowRightIcon, LostDogIllustration, SparklePetIcon } from '../components/Icons';

const QUESTIONS = [
  {
    key: 'homeType',
    title: 'What kind of home do you live in?',
    subtitle: 'Helps us match pets comfortable with your living space.',
    options: [
      { value: 'Apartment', label: 'Apartment / Flat', desc: 'Indoor living with balcony or nearby park' },
      { value: 'House', label: 'Independent House', desc: 'Extra room, courtyard, or fenced yard' },
    ],
  },
  {
    key: 'timeAvailable',
    title: 'How much daily time can you spend with your pet?',
    subtitle: 'Includes walks, playtime, grooming, and bonding.',
    options: [
      { value: 'Under 1 hour', label: 'Under 1 hour', desc: 'Best for calm, independent companions' },
      { value: '1 to 3 hours', label: '1 to 3 hours', desc: 'Balanced daily walks and play' },
      { value: '3+ hours', label: '3+ hours', desc: 'Great for active dogs and high-energy pets' },
    ],
  },
  {
    key: 'species',
    title: 'Which companion are you hoping to welcome?',
    subtitle: 'Select a preference or stay open to any species.',
    options: [
      { value: 'Dog', label: 'Dog', desc: 'Loyal walking & adventure buddy' },
      { value: 'Cat', label: 'Cat', desc: 'Cozy, graceful indoor companion' },
      { value: 'Any', label: 'Any', desc: 'Open to dogs, cats, or small pets' },
    ],
  },
  {
    key: 'firstTime',
    title: 'Are you a first-time pet parent?',
    subtitle: 'We prioritize beginner-friendly pets for first-time adopters.',
    options: [
      { value: 'Yes', label: 'Yes, first time', desc: 'Looking for an easygoing, adaptable pet' },
      { value: 'No', label: 'No, I have experience', desc: 'Comfortable with training or special routines' },
    ],
  },
  {
    key: 'energy',
    title: 'What energy level fits your lifestyle?',
    subtitle: 'Think about your daily routine and weekend habits.',
    options: [
      { value: 'Calm', label: 'Calm & Relaxed', desc: 'Gentle strolls and cozy afternoons' },
      { value: 'Active', label: 'Active & Playful', desc: 'Morning runs, fetch, and outdoor fun' },
    ],
  },
];

export default function PetQuizPage() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({
    homeType: '',
    timeAvailable: '',
    species: '',
    firstTime: '',
    energy: '',
  });
  const [stepError, setStepError] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [fetchError, setFetchError] = useState('');

  const currentQuestion = QUESTIONS[step];
  const progressPct = Math.round(((step + 1) / QUESTIONS.length) * 100);

  const handleSelect = (value) => {
    setStepError('');
    setAnswers((prev) => ({ ...prev, [currentQuestion.key]: value }));
  };

  const handleNext = async () => {
    const val = answers[currentQuestion.key];
    if (!val) {
      setStepError('Please select an option to continue.');
      return;
    }

    if (step < QUESTIONS.length - 1) {
      setStep((s) => s + 1);
      return;
    }

    // Final step: fetch matches from backend
    setLoading(true);
    setFetchError('');
    try {
      const params = new URLSearchParams(answers);
      const data = await apiRequest(`/api/animals/match?${params.toString()}`);
      setResults(Array.isArray(data) ? data : []);
    } catch (err) {
      setFetchError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRetake = () => {
    setResults(null);
    setStep(0);
    setStepError('');
    setFetchError('');
    setAnswers({
      homeType: '',
      timeAvailable: '',
      species: '',
      firstTime: '',
      energy: '',
    });
  };

  if (loading) {
    return <Loader text="Calculating your best pet matches..." />;
  }

  if (results !== null) {
    return (
      <div className="container" style={{ paddingBottom: '4rem' }}>
        <div className="page-header">
          <div>
            <h1>
              Your Pet <span className="highlight-word">Matches</span>
            </h1>
            <p style={{ color: 'var(--ink-soft)' }}>
              Ranked by compatibility with your home, daily schedule, and experience.
            </p>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleRetake}>
            Retake Quiz
          </button>
        </div>

        {fetchError ? (
          <div className="alert alert-error">{fetchError}</div>
        ) : results.length === 0 ? (
          <div className="empty-state">
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
              <LostDogIllustration />
            </div>
            <h3>No available pets right now</h3>
            <p style={{ marginBottom: '1rem' }}>
              Check back soon or browse all listings once shelters post new companions.
            </p>
            <Link to="/animals" className="btn btn-primary btn-sm">
              Explore Pets <ArrowRightIcon size={14} />
            </Link>
          </div>
        ) : (
          <div className="cards-grid">
            {results.map(({ animal, score, reasons }) => (
              <div key={animal._id} className="quiz-result-wrap">
                <div className="quiz-score-bar-card">
                  <div className="quiz-score-header">
                    <span className="quiz-score-badge">{score}% Match</span>
                    <div className="quiz-progress-track" aria-hidden="true">
                      <div className="quiz-progress-fill" style={{ width: `${score}%` }} />
                    </div>
                  </div>
                  <p className="quiz-why-text">
                    <strong>Why it matches:</strong> {reasons.join(' • ')}
                  </p>
                </div>
                <AnimalCard animal={animal} hideAvailableTag />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingBottom: '4rem' }}>
      <div className="form-card form-card-wide quiz-card">
        <div className="quiz-top-meta">
          <span className="collar-tag tag-marigold">
            <SparklePetIcon size={13} /> Step {step + 1} of {QUESTIONS.length}
          </span>
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--ink-muted)' }}>
            {progressPct}%
          </span>
        </div>

        <div className="quiz-progress-track" style={{ marginBottom: '1.5rem' }}>
          <div className="quiz-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <h1 style={{ fontSize: '1.8rem', marginBottom: '0.35rem' }}>{currentQuestion.title}</h1>
        <p style={{ color: 'var(--ink-soft)', marginBottom: '1.35rem' }}>
          {currentQuestion.subtitle}
        </p>

        {stepError && <div className="alert alert-error">{stepError}</div>}

        <div className="quiz-options-grid">
          {currentQuestion.options.map((opt) => {
            const selected = answers[currentQuestion.key] === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                className={`quiz-option-btn ${selected ? 'selected' : ''}`}
                onClick={() => handleSelect(opt.value)}
              >
                <strong>{opt.label}</strong>
                <span>{opt.desc}</span>
              </button>
            );
          })}
        </div>

        <div className="quiz-nav-row">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={step === 0}
            onClick={() => {
              setStepError('');
              setStep((s) => s - 1);
            }}
          >
            ← Back
          </button>

          <button type="button" className="btn btn-primary" onClick={handleNext}>
            {step === QUESTIONS.length - 1 ? 'See My Matches' : 'Next'} <ArrowRightIcon size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
