import React, { useEffect, useState } from 'react';
import { backend } from './api.js';
import DashboardPage from './pages/DashboardPage.jsx';
import DevicesPage from './pages/DevicesPage.jsx';
import HealthPage from './pages/HealthPage.jsx';
import PredictionPage from './pages/PredictionPage.jsx';
import ServicePage from './pages/ServicePage.jsx';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', hint: 'Overview' },
  { id: 'devices', label: 'Devices', hint: 'Register and edit' },
  { id: 'health', label: 'Health monitoring', hint: 'CPU, RAM, disk' },
  { id: 'prediction', label: 'AI prediction', hint: 'Risk level' },
  { id: 'service', label: 'Service requests', hint: 'Maintenance' },
];

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [mode, setMode] = useState(backend.mode);
  const [toast, setToast] = useState(null);

  useEffect(() => backend.subscribe(setMode), []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = (message, type = 'success') => setToast({ message, type, id: Date.now() });

  const go = (id) => {
    setPage(id);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const active = NAV.find((item) => item.id === page);

  return (
    <div className={`app ${menuOpen ? 'menu-open' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">PD</div>
          <div>
            <strong>Predictive Care</strong>
            <span>Device maintenance</span>
          </div>
        </div>

        <nav className="nav" aria-label="Main navigation">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${page === item.id ? 'is-active' : ''}`}
              onClick={() => go(item.id)}
            >
              <span className="nav-dot" />
              <span className="nav-text">
                <strong>{item.label}</strong>
                <small>{item.hint}</small>
              </span>
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <span className={`mode-dot ${mode === 'live' ? 'is-live' : ''}`} />
          <div>
            <strong>{mode === 'live' ? 'Live backend' : 'Demo data'}</strong>
            <small>{mode === 'live' ? 'Spring Boot API connected' : 'Start the API for live data'}</small>
          </div>
        </div>
      </aside>

      <button
        type="button"
        className="nav-overlay"
        aria-label="Close menu"
        onClick={() => setMenuOpen(false)}
      />

      <div className="main">
        <header className="topbar">
          <button
            type="button"
            className="hamburger"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
          <div className="crumb">
            <span>Predictive maintenance</span>
            <strong>{active ? active.label : 'Dashboard'}</strong>
          </div>
          <span className="today">
            {new Date().toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
          </span>
        </header>

        <main className="content">
          {page === 'dashboard' && <DashboardPage notify={notify} onNavigate={go} />}
          {page === 'devices' && <DevicesPage notify={notify} />}
          {page === 'health' && <HealthPage notify={notify} />}
          {page === 'prediction' && <PredictionPage notify={notify} />}
          {page === 'service' && <ServicePage notify={notify} />}
        </main>

        <footer className="app-foot">
          Predictive Device Maintenance and Service Management System
        </footer>
      </div>

      {toast ? (
        <div className={`toast toast-${toast.type}`} role="status" key={toast.id}>
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
