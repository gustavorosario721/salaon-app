import React, { useEffect, useState } from 'react';
import { PrimaryNavigation } from '../navigation/PrimaryNavigation.jsx';
import { AvatarPortrait, readAvatar, writeAvatar } from '../profile/Avatar.jsx';

function iconMarkup(name) {
  return window.SalaONLegacyCore?.svgIcon(name) || '';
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
  onAvatarEdit,
  onLogout,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(themePreference || 'system');
  const [avatar, setAvatar] = useState(() => readAvatar(user));

  useEffect(() => {
    let active = true;
    setAvatar(readAvatar(user));
    function handleAvatarUpdate(event) {
      if (String(event.detail?.userId) !== String(user?.id)) return;
      setAvatar(event.detail.avatar || readAvatar(user));
    }
    window.addEventListener('salaon:avatar-updated', handleAvatarUpdate);
    fetch('/api/profile/avatar', { credentials: 'same-origin' })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!active || !data?.avatar) return;
        setAvatar(data.avatar);
        writeAvatar(user, data.avatar);
      })
      .catch(() => {});
    return () => {
      active = false;
      window.removeEventListener('salaon:avatar-updated', handleAvatarUpdate);
    };
  }, [user?.id, user?.email, user?.name]);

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
    <>
      <header className="topbar app-topbar glass-card">
        <div className="brand-lockup">
          <span className="brand-symbol-frame brand-nav-symbol" aria-hidden="true">
            <img src="/assets/salaon-symbol.jpg" alt="" />
          </span>
          <span className="brand-name" aria-label="SalaON">Sala<span>ON</span></span>
        </div>

        <div className="topbar-context" aria-label="Área atual">
          <span>{roleLabel}</span>
          <strong>{pages.find(([id]) => id === currentPage)?.[2] || 'SalaON'}</strong>
        </div>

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
          <div className="profile-avatar-wrap">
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
              <span className="user-avatar" aria-hidden="true"><AvatarPortrait avatar={avatar} /></span>
            </button>
            <button
              className="avatar-edit-trigger"
              type="button"
              aria-label="Personalizar avatar"
              title="Personalizar avatar"
              onClick={onAvatarEdit}
            >
              <span aria-hidden="true">✎</span>
            </button>
          </div>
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

      <aside className={`app-sidebar glass-card ${menuOpen ? 'is-open' : ''}`} aria-label="Navegação do SalaON">
        <nav id="main-nav" className="main-nav" aria-label="Navegação principal">
          <PrimaryNavigation pages={pages} currentPage={currentPage} onNavigate={navigate} />
        </nav>
        <span className="sidebar-footnote">Seu espaço, em harmonia</span>
      </aside>
    </>
  );
}
