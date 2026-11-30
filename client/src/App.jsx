import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router';
import { useAuth } from '@/auth/AuthContext';
import { LoginPage } from '@/auth/LoginPage';
import { Dashboard } from '@/dashboard/Dashboard';
import { ArtworkDetail, ArtworkFormPage, Collection } from '@/collection/Collection';
import { api } from '@/lib/api';

function AuthGate({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted">Cargando sesión…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AppShell({ children }) {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      navigate('/login', { replace: true });
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink className="brand" to="/" end>
          <span className="brand-mark">S</span>
          <span>SketchLog</span>
        </NavLink>

        <nav className="main-nav" aria-label="Navegación principal">
          <NavLink to="/" end>
            <span className="nav-icon" aria-hidden="true">⌂</span>
            <span>Resumen</span>
          </NavLink>
          <NavLink to="/coleccion">
            <span className="nav-icon" aria-hidden="true">□</span>
            <span>Mi bitácora</span>
          </NavLink>
          <NavLink to="/coleccion/nueva">
            <span className="nav-icon nav-icon-add" aria-hidden="true">+</span>
            <span>Nueva obra</span>
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="avatar" aria-hidden="true">{user?.username?.slice(0, 1).toUpperCase()}</div>
          <div className="sidebar-user">
            <strong>{user?.username}</strong>
            <span>Artista</span>
          </div>
          <button className="icon-button" type="button" onClick={logout} title="Cerrar sesión" aria-label="Cerrar sesión">
            ↗
          </button>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <AuthGate>
            <AppShell><Dashboard /></AppShell>
          </AuthGate>
        }
      />
      <Route
        path="/coleccion"
        element={
          <AuthGate>
            <AppShell><Collection /></AppShell>
          </AuthGate>
        }
      />
      <Route
        path="/coleccion/nueva"
        element={
          <AuthGate>
            <AppShell><ArtworkFormPage /></AppShell>
          </AuthGate>
        }
      />
      <Route
        path="/coleccion/:id"
        element={
          <AuthGate>
            <AppShell><ArtworkDetail /></AppShell>
          </AuthGate>
        }
      />
      <Route
        path="/coleccion/:id/editar"
        element={
          <AuthGate>
            <AppShell><ArtworkFormPage /></AppShell>
          </AuthGate>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
