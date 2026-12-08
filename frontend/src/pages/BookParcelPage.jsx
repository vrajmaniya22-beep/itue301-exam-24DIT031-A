import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [hubsLoading, setHubsLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadHubs() {
      try {
        const res = await fetch(`${API_URL}/hubs`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to load hubs');
        if (active) {
          const list = data.hubs || [];
          setHubs(list);
          const firstOperational = list.find((h) => h.isOperational) || list[0];
          if (firstOperational) setOriginHubId(firstOperational._id);
        }
      } catch (err) {
        if (active) setError(err.message || 'Could not load origin hubs.');
      } finally {
        if (active) setHubsLoading(false);
      }
    }
    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derived value during render (never stored in separate state)
  const parsedWeight = parseFloat(weightKg);
  const baseCharge = Number.isFinite(parsedWeight) && parsedWeight > 0 ? 50 + 20 * parsedWeight : 0;
  const estimatedCharge =
    baseCharge > 0
      ? Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Booking failed');
      }

      setBookedParcel(data.parcel);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      setError(err.message || 'Unable to book parcel. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Book a Parcel</h1>
        <p className="muted">
          Choose an operational origin hub, destination city, weight (0.1–30 kg), and service tier.
        </p>
      </div>

      <div className="card form-card">
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {bookedParcel && (
          <div className="alert alert-success" role="status" aria-live="polite">
            <strong>Parcel booked!</strong> Tracking ID:{' '}
            <code className="tracking-highlight">{bookedParcel.trackingId}</code> · Server
            charge: <strong>₹{bookedParcel.charge}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-group">
            <label htmlFor="originHubId">
              Origin Hub <span aria-hidden="true">*</span>
            </label>
            <select
              id="originHubId"
              name="originHubId"
              required
              disabled={hubsLoading}
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
            >
              {hubsLoading && <option value="">Loading hubs...</option>}
              {!hubsLoading && hubs.length === 0 && <option value="">No hubs available</option>}
              {hubs.map((hub) => (
                <option key={hub._id} value={hub._id}>
                  {hub.name} — {hub.city} ({hub.pincode})
                  {!hub.isOperational ? ' [Not Operational]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="destinationCity">
              Destination City <span aria-hidden="true">*</span>
            </label>
            <input
              id="destinationCity"
              name="destinationCity"
              type="text"
              required
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Mumbai"
            />
          </div>

          <div className="form-group">
            <label htmlFor="weightKg">
              Weight (kg) <span aria-hidden="true">*</span>
            </label>
            <input
              id="weightKg"
              name="weightKg"
              type="number"
              step="0.1"
              min="0.1"
              max="30"
              required
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              aria-describedby="weight-hint"
            />
            <span id="weight-hint" className="field-hint">
              Allowed range: 0.1 kg to 30 kg.
            </span>
          </div>

          <fieldset className="service-fieldset">
            <legend>Service Type</legend>
            <div className="radio-row">
              <label className="radio-option">
                <input
                  type="radio"
                  name="serviceType"
                  value="standard"
                  checked={serviceType === 'standard'}
                  onChange={(e) => setServiceType(e.target.value)}
                />
                <span>Standard (₹50 + ₹20/kg)</span>
              </label>

              <label className="radio-option">
                <input
                  type="radio"
                  name="serviceType"
                  value="express"
                  checked={serviceType === 'express'}
                  onChange={(e) => setServiceType(e.target.value)}
                />
                <span>Express (1.5× priority rate)</span>
              </label>
            </div>
          </fieldset>

          <div className="estimate-banner" aria-live="polite">
            <span>Estimated charge:</span>
            <strong>₹{estimatedCharge}</strong>
          </div>

          <button type="submit" className="btn-primary" disabled={submitting || hubsLoading}>
            {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
          </button>
        </form>
      </div>
    </section>
  );
}
