import React, { useEffect, useState } from 'react';
import { PrimaryNavigation } from '../navigation/PrimaryNavigation.jsx';

function iconMarkup(name) {
  return window.SalaONLegacyCore?.svgIcon(name) || '';
}

function initials(name) {
  return String(name || 'S')
    .split(/\\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function AppHeader({
  pages,
  currentPage,
  user,
  roleLabel,
  themePreference,
  onNavigate,
  onThemeChange,
  onNotifications,
  onProfile,
  onLogout,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(themePreference || 'system');

  useEffect(() => {
    setTheme(themePreference || 'system');
  }, [themePreference]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key !== 'Escape' || !menuOpen) return;
      setMenuOpen(false);
      document.getElementById('menu-toggle')?.focus();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  function chooseTheme(preference) {
    setTheme(preference);
    onThemeChange(preference);
  }

  function navigate(page) {
    setMenuOpen(false);
    onNavigate(page);
  }

  return (
    <header className="topbar glass-card">
      <div className="brand-lockup">
        <span className="brand-symbol-frame brand-nav-symbol" aria-hidden="true">
          <img src="/assets/salaon-symbol.jpg" alt="" />
        </span>
        <span className="brand-name" aria-label="SalaON">Sala<span>ON</span></span>
      </div>

      <nav
        id="main-nav"
        className={`main-nav ${menuOpen ? 'is-open' : ''}`}
        aria-label="Navegação principal"
      >
        <PrimaryNavigation
          pages={pages}
          currentPage={currentPage}
          onNavigate={navigate}
        />
      </nav>

      {user.role !== 'client' ? (
        <button
          id="notification-button"
          className="notification-button"
          type="button"
          aria-label="Abrir notificações"
          onClick={onNotifications}
        >
          <span aria-hidden="true">◉</span>
          <span className="notification-label">Avisos</span>
        </button>
      ) : null}

      <div className="theme-control theme-switch" role="group" aria-label="Tema da interface">
        {[
          { id: 'light', label: 'Claro', icon: 'sun', title: 'Tema claro' },
          { id: 'dark', label: 'Escuro', icon: 'moon', title: 'Tema escuro' },
          { id: 'system', label: 'Auto', icon: 'monitor', title: 'Seguir tema do dispositivo' },
        ].map((option) => (
          <button
            className={`theme-choice ${theme === option.id ? 'active' : ''}`}
            data-theme-choice={option.id}
            type="button"
            aria-label={option.title}
            aria-pressed={theme === option.id}
            title={option.label}
            key={option.id}
            onClick={() => chooseTheme(option.id)}
          >
            <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: iconMarkup(option.icon) }} />
            <span>{option.label}</span>
          </button>
        ))}
      </div>

      <button
        className="menu-toggle"
        id="menu-toggle"
        type="button"
        aria-label={menuOpen ? 'Fechar navegação' : 'Abrir navegação'}
        aria-controls="main-nav"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: iconMarkup('menu') }} />
      </button>

      <div className="user-chip">
        <button
          id="profile-button"
          className="profile-trigger"
          type="button"
          aria-label="Abrir perfil"
          onClick={onProfile}
        >
          <span className="user-info">
            <strong>{user.name}</strong>
            <span>{roleLabel}</span>
          </span>
          <span className="user-avatar" aria-hidden="true">{initials(user.name)}</span>
        </button>
        <button
          className="button tertiary small logout-button"
          type="button"
          data-action="logout"
          aria-label="Sair da conta"
          onClick={onLogout}
        >
          Sair
        </button>
      </div>
    </header>
  );
}
