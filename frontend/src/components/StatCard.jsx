import { useEffect, useState } from 'react';

export default function StatCard({ icon, label, value }) {
  const numericTarget = typeof value === 'number' ? value : null;
  const [displayValue, setDisplayValue] = useState(numericTarget !== null ? 0 : value);

  useEffect(() => {
    if (numericTarget === null) {
      setDisplayValue(value);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || numericTarget === 0) {
      setDisplayValue(numericTarget);
      return;
    }

    let current = 0;
    const step = Math.max(1, Math.ceil(numericTarget / 16));
    const timer = setInterval(() => {
      current += step;
      if (current >= numericTarget) {
        setDisplayValue(numericTarget);
        clearInterval(timer);
      } else {
        setDisplayValue(current);
      }
    }, 24);

    return () => clearInterval(timer);
  }, [numericTarget, value]);

  return (
    <div className="stat-card">
      <div className="stat-icon" aria-hidden="true">
        {icon}
      </div>
      <div>
        <div className="stat-value">{displayValue}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}
