import { useState } from 'react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ArrowRightIcon } from './Icons';

const TIME_SLOTS = [
  { value: '09:00', label: '09:00 AM – 09:30 AM IST' },
  { value: '09:30', label: '09:30 AM – 10:00 AM IST' },
  { value: '10:00', label: '10:00 AM – 10:30 AM IST' },
  { value: '10:30', label: '10:30 AM – 11:00 AM IST' },
  { value: '11:00', label: '11:00 AM – 11:30 AM IST' },
  { value: '11:30', label: '11:30 AM – 12:00 PM IST' },
  { value: '12:00', label: '12:00 PM – 12:30 PM IST' },
  { value: '12:30', label: '12:30 PM – 01:00 PM IST' },
  { value: '13:00', label: '01:00 PM – 01:30 PM IST' },
  { value: '13:30', label: '01:30 PM – 02:00 PM IST' },
  { value: '14:00', label: '02:00 PM – 02:30 PM IST' },
  { value: '14:30', label: '02:30 PM – 03:00 PM IST' },
  { value: '15:00', label: '03:00 PM – 03:30 PM IST' },
  { value: '15:30', label: '03:30 PM – 04:00 PM IST' },
  { value: '16:00', label: '04:00 PM – 04:30 PM IST' },
  { value: '16:30', label: '04:30 PM – 05:00 PM IST' },
  { value: '17:00', label: '05:00 PM – 05:30 PM IST' },
  { value: '17:30', label: '05:30 PM – 06:00 PM IST' },
];

function getTodayIST() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

export default function VisitBookingForm({ animalId, animalName, onSuccess, onCancel }) {
  const { showToast, refreshUnreadCount } = useAuth();
  const [date, setDate] = useState(getTodayIST());
  const [slot, setSlot] = useState('10:00');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!date || !slot) {
      setError('Please select both a date and a 30-minute time slot.');
      return;
    }

    const visitIso = `${date}T${slot}:00+05:30`;
    const parsed = new Date(visitIso);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      setError('Please choose a future date and time slot (IST).');
      return;
    }

    if (message.trim().length > 300) {
      setError('Message cannot exceed 300 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/api/visits', {
        method: 'POST',
        body: JSON.stringify({
          animalId,
          visitDate: visitIso,
          message: message.trim(),
        }),
      });
      showToast(`Visit request sent for ${animalName}!`, 'success');
      refreshUnreadCount();
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="visit-booking-box" onSubmit={handleSubmit} noValidate>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
        <h3 style={{ fontSize: '1.15rem' }}>Schedule a Shelter Visit</h3>
        {onCancel && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
            Close
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="visit-date" className="form-label">
            Preferred Date *
          </label>
          <input
            id="visit-date"
            type="date"
            min={getTodayIST()}
            className="form-control"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="visit-slot" className="form-label">
            30-Min Time Slot (IST) *
          </label>
          <select
            id="visit-slot"
            className="form-control"
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
          >
            {TIME_SLOTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="visit-message" className="form-label">
          Note for the Shelter (optional, {message.length}/300)
        </label>
        <textarea
          id="visit-message"
          className="form-control"
          style={{ minHeight: '72px' }}
          maxLength={300}
          placeholder="e.g. Looking forward to meeting Bruno with my family..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      <button type="submit" className="btn btn-secondary btn-sm" disabled={submitting}>
        {submitting ? 'Sending Request...' : 'Request Visit'} <ArrowRightIcon size={14} />
      </button>
    </form>
  );
}
