import { Link } from 'react-router-dom';
import { LostDogIllustration, ArrowRightIcon } from '../components/Icons';

export default function NotFoundPage() {
  return (
    <div className="container" style={{ padding: '4.5rem 1.25rem', textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
        <LostDogIllustration />
      </div>
      <h1 style={{ fontSize: '2.4rem', marginBottom: '0.5rem' }}>
        404 — Page <span className="highlight-word">Not Found</span>
      </h1>
      <p style={{ color: 'var(--ink-soft)', marginBottom: '1.75rem' }}>
        Looks like this pup wandered off the trail. Let&apos;s head back home!
      </p>
      <Link to="/" className="btn btn-primary">
        Back to Forever Home <ArrowRightIcon size={16} />
      </Link>
    </div>
  );
}
