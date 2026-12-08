import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;
const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

export default function AgentPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'agent') return;
    let active = true;

    async function loadAgentData() {
      setLoading(true);
      try {
        const [hubsRes, parcelsRes] = await Promise.all([
          fetch(`${API_URL}/hubs`),
          fetch(`${API_URL}/parcels`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (parcelsRes.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        const hubsData = await hubsRes.json();
        const parcelsData = await parcelsRes.json();

        if (active) {
          setHubs(hubsData.hubs || []);
          setParcels(parcelsData.parcels || []);
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load agent workspace.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAgentData();
    return () => {
      active = false;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  const handleToggleHub = async (hubId) => {
    setError('');
    setStatusMessage('');
    try {
      const res = await fetch(`${API_URL}/hubs/${hubId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not update hub');
      setHubs((prev) => prev.map((h) => (h._id === data.hub._id ? data.hub : h)));
      setStatusMessage(
        `Updated ${data.hub.name} to ${data.hub.isOperational ? 'Operational' : 'Maintenance'} (cache invalidated).`
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdvanceStatus = async (parcelId, nextStatus) => {
    setError('');
    setStatusMessage('');
    try {
      const res = await fetch(`${API_URL}/parcels/${parcelId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Could not advance status');
      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? { ...p, status: data.parcel.status } : p))
      );
      setStatusMessage(`Parcel ${data.parcel.trackingId} moved to "${data.parcel.status}".`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Agent Operations Panel</h1>
        <p className="muted">
          Lazy-loaded delivery agent workspace for hub availability toggles and forward-only parcel status updates.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {statusMessage && (
        <div className="alert alert-success" role="status" aria-live="polite">
          {statusMessage}
        </div>
      )}

      {loading ? (
        <div className="loading-state" role="status">
          Loading agent tools...
        </div>
      ) : (
        <div className="agent-grid">
          <div className="card">
            <h2>Hub Operational Status</h2>
            <ul className="agent-list">
              {hubs.map((hub) => (
                <li key={hub._id} className="agent-list-item">
                  <div>
                    <strong>{hub.name}</strong>
                    <div className="muted">
                      {hub.city} · {hub.pincode}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={hub.isOperational ? 'btn-outline' : 'btn-primary'}
                    onClick={() => handleToggleHub(hub._id)}
                  >
                    {hub.isOperational ? 'Operational (Disable)' : 'Disabled (Enable)'}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <h2>Parcel Status Updates</h2>
            {parcels.length === 0 ? (
              <p className="muted">No parcels queued for status updates.</p>
            ) : (
              <ul className="agent-list">
                {parcels.map((parcel) => {
                  const next = NEXT_STATUS[parcel.status];
                  return (
                    <li key={parcel._id} className="agent-list-item">
                      <div>
                        <strong>{parcel.trackingId}</strong> → {parcel.destinationCity}
                        <div className="muted">
                          Current: <strong>{parcel.status}</strong> · ₹{parcel.charge}
                        </div>
                      </div>
                      {next ? (
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => handleAdvanceStatus(parcel._id, next)}
                        >
                          Move to {next}
                        </button>
                      ) : (
                        <span className="muted">Final state</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
