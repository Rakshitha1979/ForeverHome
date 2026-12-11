import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useScrollReveal } from '../utils/useReveal';
import AnimalCard from '../components/AnimalCard';
import {
  PawIcon,
  ArrowRightIcon,
  DogIcon,
  CatIcon,
  SparklePetIcon,
  PawTrailDivider,
  SearchIcon,
  ClipboardIcon,
  HeartHomeIcon,
  CheckCircleIcon,
  UsersIcon,
} from '../components/Icons';

const FAQS = [
  {
    q: 'How does the adoption or foster process work?',
    a: 'Browse available pets or take our Find Your Match quiz, submit an Adoption or Foster application, and optionally schedule a 30-minute shelter visit. The shelter reviews your request and updates your dashboard.',
  },
  {
    q: 'Is there any platform fee for adopters?',
    a: 'Forever Home is completely free for adopters and foster volunteers. Any standard shelter vaccination or sterilization charges are discussed directly with the shelter.',
  },
  {
    q: 'What is the difference between Adoption and Fostering?',
    a: 'Adoption gives a pet a permanent forever home. Fostering provides temporary safe care while a shelter prepares the pet for permanent adoption.',
  },
  {
    q: 'Do shelters verify home suitability?',
    a: 'Yes, shelters review your application details, phone number, and address, and may invite you for an in-person shelter visit before final approval.',
  },
];

const INDIAN_CITIES = [
  'All Cities',
  'Bengaluru',
  'Hyderabad',
  'Mysuru',
  'Chennai',
  'Pune',
];

const HAPPY_TAILS = [
  {
    id: 1,
    photo: '/images/story-1.jpg',
    quote:
      'Adopting from Paws & Claws in Indiranagar was seamless. Our evening walks in Cubbon Park are now the best part of every day.',
    author: 'Rohan & Meera Kulkarni',
    city: 'Bengaluru, Karnataka',
  },
  {
    id: 2,
    photo: '/images/story-2.jpg',
    quote:
      'We started as weekend foster volunteers in Banjara Hills and ended up finding our lifelong best friend.',
    author: 'Karthik Reddy',
    city: 'Hyderabad, Telangana',
  },
  {
    id: 3,
    photo: '/images/story-3.jpg',
    quote:
      'The shelter shared vaccination records and helped our Indie settle into apartment life within a week.',
    author: 'Priya Nair',
    city: 'Pune, Maharashtra',
  },
];

function CountUpStat({ target, suffix = '', label }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setCount(target);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        let current = 0;
        const step = Math.max(1, Math.ceil(target / 32));
        const timer = setInterval(() => {
          current += step;
          if (current >= target) {
            setCount(target);
            clearInterval(timer);
          } else {
            setCount(current);
          }
        }, 28);
        observer.disconnect();
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target]);

  return (
    <div ref={ref}>
      <div className="home-stat-num">
        {count}
        {suffix}
      </div>
      <div className="home-stat-label">{label}</div>
    </div>
  );
}

export default function HomePage() {
  const { isAuthenticated, user, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  const [featuredAnimals, setFeaturedAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [matchSpecies, setMatchSpecies] = useState('Dog');
  const [matchCity, setMatchCity] = useState('All Cities');
  const [openFaq, setOpenFaq] = useState(0);

  useScrollReveal([loading]);

  useEffect(() => {
    let ignore = false;
    apiRequest('/api/animals')
      .then((data) => {
        if (!ignore) {
          setFeaturedAnimals(Array.isArray(data) ? data.slice(0, 6) : []);
        }
      })
      .catch(() => {
        if (!ignore) setFeaturedAnimals([]);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const handleFindMatch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (matchSpecies && matchSpecies !== 'All') params.set('species', matchSpecies);
    if (matchCity && matchCity !== 'All Cities') params.set('location', matchCity);
    navigate(`/animals?${params.toString()}`);
  };

  const marqueeItems = ['Adopt', 'Foster', 'Love', 'Repeat', 'Adopt', 'Foster', 'Love', 'Repeat'];

  return (
    <div>
      {/* Hero Section */}
      <section className="hero">
        <PawIcon size={34} className="hero-paw-doodle hero-paw-1" />
        <PawIcon size={28} className="hero-paw-doodle hero-paw-2" />
        <PawIcon size={32} className="hero-paw-doodle hero-paw-3" />

        <div className="container hero-grid">
          <div>
            <span className="hero-eyebrow">
              <PawIcon size={15} />
              <span>India&apos;s Pet Adoption &amp; Foster Network</span>
            </span>
            <h1>
              Help Them Find Their <span className="highlight-word">Forever</span> Home
            </h1>
            <p className="hero-subtitle">
              Every pet deserves a forever home. Connect with verified local shelters across India
              to adopt a vaccinated companion or offer warm temporary foster care.
            </p>
            <div className="hero-actions">
              <Link to="/animals" className="btn btn-primary">
                Meet the Pets <ArrowRightIcon size={16} />
              </Link>
              <Link
                to="/quiz"
                className="btn btn-secondary"
              >
                Take Match Quiz
              </Link>
              <Link
                to={isAuthenticated ? getDashboardPath(user.role) : '/register'}
                className="btn btn-outline"
              >
                {isAuthenticated ? 'Open Dashboard' : 'Become a Foster'}
              </Link>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-floating-tag">Sample: 120+ tails adopted</div>
            <div className="hero-blob-wrap">
              <img
                src="/images/hero-dog.jpg"
                alt="Happy golden puppy sitting on green grass in warm sunlight"
              />
            </div>
            <div className="hero-mini-polaroid hero-mini-1" aria-hidden="true">
              <img src="/images/story-1.jpg" alt="" />
              <span>Cubbon Park</span>
            </div>
            <div className="hero-mini-polaroid hero-mini-2" aria-hidden="true">
              <img src="/images/story-3.jpg" alt="" />
              <span>Evening Walk</span>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee Strip */}
      <div className="marquee-strip" aria-hidden="true">
        <div className="marquee-track">
          {[...marqueeItems, ...marqueeItems].map((word, idx) => (
            <span key={`${word}-${idx}`} className="marquee-item">
              <span>{word}</span>
              <PawIcon size={16} />
            </span>
          ))}
        </div>
      </div>

      {/* Animated Stats Row */}
      <section className="home-stats-band">
        <div className="container">
          <div className="home-stats-grid">
            <CountUpStat target={128} suffix="+" label="Pets Adopted" />
            <CountUpStat target={24} suffix="+" label="Partner Shelters" />
            <CountUpStat target={140} suffix="+" label="Happy Families" />
            <CountUpStat target={12} label="Indian Cities" />
          </div>
          <p
            style={{
              textAlign: 'center',
              fontSize: '0.78rem',
              color: 'var(--ink-muted)',
              marginTop: '0.75rem',
            }}
          >
            Sample figures for demo
          </p>
        </div>
      </section>

      {/* How It Works */}
      <section className="section rangoli-bg">
        <div className="container">
          <div className="section-header reveal">
            <h2>
              How <span className="highlight-word">Forever Home</span> Works
            </h2>
            <p>
              Three simple steps to bring home a vaccinated companion or support a foster pet.
            </p>
          </div>

          <div className="steps-grid">
            <div className="step-card reveal">
              <div className="step-badge">
                <SearchIcon size={20} />
              </div>
              <h3>1. Browse &amp; Filter Pets</h3>
              <p>
                Explore available Indie dogs, cats, and small companions by city, species, or
                breed from verified shelters.
              </p>
            </div>

            <div className="step-card reveal">
              <div className="step-badge">
                <ClipboardIcon size={20} />
              </div>
              <h3>2. Send Your Application</h3>
              <p>
                Choose Adoption or Foster Care, share your home details, and submit your request
                directly to the shelter.
              </p>
            </div>

            <div className="step-card reveal">
              <div className="step-badge">
                <HeartHomeIcon size={20} />
              </div>
              <h3>3. Welcome Them Home</h3>
              <p>
                Track live approval updates on your dashboard and coordinate pickup with your
                shelter.
              </p>
            </div>
          </div>

          <div style={{ marginTop: '2.25rem' }}>
            <PawTrailDivider variant="cream" />
          </div>

          {/* Find Your Match Quick Picker */}
          <form className="matcher-box reveal" onSubmit={handleFindMatch} style={{ marginTop: '2rem' }}>
            <div>
              <h3 style={{ fontSize: '1.45rem', marginBottom: '0.25rem' }}>
                Find Your <span className="highlight-word">Match</span>
              </h3>
              <p style={{ color: 'var(--ink-soft)', fontSize: '0.94rem' }}>
                Pick a companion type and city to jump straight to matching pets.
              </p>

              <div className="matcher-controls">
                {[
                  { value: 'Dog', label: 'Dog', Icon: DogIcon },
                  { value: 'Cat', label: 'Cat', Icon: CatIcon },
                  { value: 'Other', label: 'Other', Icon: SparklePetIcon },
                ].map(({ value, label, Icon }) => (
                  <button
                    key={value}
                    type="button"
                    className={`species-pill-btn ${matchSpecies === value ? 'active' : ''}`}
                    onClick={() => setMatchSpecies(value)}
                  >
                    <Icon size={16} />
                    <span>{label}</span>
                  </button>
                ))}

                <select
                  className="form-control"
                  style={{ width: 'auto', minWidth: '175px' }}
                  aria-label="Choose city"
                  value={matchCity}
                  onChange={(e) => setMatchCity(e.target.value)}
                >
                  {INDIAN_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-primary">
              Show Matches <ArrowRightIcon size={16} />
            </button>
          </form>
        </div>
      </section>

      {/* Meet the Pets (6 Polaroid Cards) */}
      <section className="section" style={{ backgroundColor: 'var(--bg-warm-tint)' }}>
        <div className="container">
          <div className="section-header reveal">
            <h2>
              Meet the <span className="highlight-word">Pets</span>
            </h2>
            <p>Each polaroid below is a real companion waiting for a loving home.</p>
          </div>

          {loading ? (
            <div className="cards-grid">
              {[1, 2, 3].map((n) => (
                <div key={n} className="skeleton-card">
                  <div className="skeleton-box" style={{ height: '220px', marginBottom: '0.85rem' }} />
                  <div className="skeleton-box" style={{ height: '24px', width: '55%', marginBottom: '0.5rem' }} />
                  <div className="skeleton-box" style={{ height: '16px', width: '80%' }} />
                </div>
              ))}
            </div>
          ) : featuredAnimals.length === 0 ? (
            <div className="empty-state">
              <h3>No pets listed yet</h3>
              <p>Check back soon or register as a shelter to post your first animal.</p>
            </div>
          ) : (
            <>
              <div className="cards-grid">
                {featuredAnimals.map((animal) => (
                  <AnimalCard key={animal._id} animal={animal} hideAvailableTag />
                ))}
              </div>
              <div style={{ textAlign: 'center', marginTop: '2.5rem' }}>
                <Link to="/animals" className="btn btn-secondary">
                  Explore All Available Pets <ArrowRightIcon size={16} />
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      <PawTrailDivider variant="cream" />

      {/* Happy Tails Testimonials */}
      <section className="section rangoli-bg">
        <div className="container">
          <div className="section-header reveal">
            <h2>
              Happy <span className="highlight-word">Tails</span>
            </h2>
            <p>Stories from families and foster volunteers across India (sample stories).</p>
          </div>

          <div className="stories-grid">
            {HAPPY_TAILS.map((story) => (
              <article key={story.id} className="story-card reveal">
                <img src={story.photo} alt={`${story.author} walking with their adopted pet`} />
                <div className="story-body">
                  <p className="story-quote">&ldquo;{story.quote}&rdquo;</p>
                  <div className="story-author">{story.author}</div>
                  <div className="story-sample-tag">
                    {story.city} • Sample story
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Why Adopt Section */}
      <section className="section">
        <div className="container">
          <div className="section-header reveal">
            <h2>
              Why <span className="highlight-word">Adopt</span> Through Forever Home?
            </h2>
            <p>Thoughtful matching, transparent health records, and caring local shelters.</p>
          </div>
          <div className="why-grid">
            <div className="step-card reveal">
              <div className="step-badge"><CheckCircleIcon size={20} /></div>
              <h3>Health Transparency</h3>
              <p>Clear vaccination, sterilization, and deworming records shared upfront.</p>
            </div>
            <div className="step-card reveal">
              <div className="step-badge"><HeartHomeIcon size={20} /></div>
              <h3>Saves a Life</h3>
              <p>Every adoption opens shelter space for another rescued Indie or stray.</p>
            </div>
            <div className="step-card reveal">
              <div className="step-badge"><UsersIcon size={20} /></div>
              <h3>Lifelong Companion</h3>
              <p>Match with a pet whose energy and home needs fit your daily routine.</p>
            </div>
            <div className="step-card reveal">
              <div className="step-badge"><PawIcon size={20} /></div>
              <h3>Free for Adopters</h3>
              <p>Zero platform fees for adopters, foster volunteers, and animal shelters.</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="section" style={{ paddingTop: '1rem' }}>
        <div className="container">
          <div className="section-header reveal">
            <h2>
              Frequently Asked <span className="highlight-word">Questions</span>
            </h2>
          </div>
          <div className="faq-list">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="faq-item">
                  <button
                    type="button"
                    className="faq-btn"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <span aria-hidden="true">{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && <div className="faq-answer">{item.a}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA Banner for Shelters */}
      <section className="section" style={{ paddingTop: '1rem' }}>
        <div className="container">
          <div className="shelter-cta-banner reveal">
            <div>
              <h2>Run a shelter? List your animals for free</h2>
              <p>
                Join Paws &amp; Claws Sanctuary and Sunny Tail Rescue. Manage listings, upload
                photos, and review adoption or foster applications in one place.
              </p>
            </div>
            <Link to="/register" className="btn btn-primary">
              Register Your Shelter <ArrowRightIcon size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
