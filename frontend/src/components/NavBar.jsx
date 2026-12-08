import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? (role === 'agent' ? '/agent' : '/my-parcels') : '/'} className="brand">
          <span className="brand-mark">SP</span>
          <span>SwiftParcel</span>
        </Link>

        <nav aria-label="Primary navigation" className="nav-links">
          {!token && (
            <Link
              to="/"
              aria-current={location.pathname === '/' ? 'page' : undefined}
              className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
            >
              Login
            </Link>
          )}

          {token && role !== 'agent' && (
            <>
              <Link
                to="/book"
                aria-current={location.pathname === '/book' ? 'page' : undefined}
                className={`nav-link ${location.pathname === '/book' ? 'active' : ''}`}
              >
                Book Parcel
              </Link>
              <Link
                to="/my-parcels"
                aria-current={location.pathname === '/my-parcels' ? 'page' : undefined}
                className={`nav-link ${location.pathname === '/my-parcels' ? 'active' : ''}`}
              >
                My Parcels
              </Link>
            </>
          )}

          {token && role === 'agent' && (
            <Link
              to="/agent"
              aria-current={location.pathname === '/agent' ? 'page' : undefined}
              className={`nav-link ${location.pathname === '/agent' ? 'active' : ''}`}
            >
              Agent Panel
            </Link>
          )}
        </nav>

        {token && (
          <div className="nav-user">
            <span className="user-pill">
              {customer?.name || customer?.email} ({role})
            </span>
            <button type="button" className="btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
