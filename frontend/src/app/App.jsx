import React, { useEffect, useState } from 'react';
import { AuthPage } from '../modules/auth/AuthPage.jsx';
import { GlassScene } from '../components/visual/GlassScene.jsx';
import { ModalHost } from '../components/overlay/ModalHost.jsx';
import { ToastRegion } from '../components/feedback/ToastRegion.jsx';
import { LegacyWorkspace } from './LegacyWorkspace.jsx';
import { AvatarBuilder } from '../modules/profile/AvatarBuilder.jsx';

function loadScript(src, marker) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[${marker}]`);
    if (existing) {
      if (existing.dataset.loaded === 'true') return resolve();
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', reject, { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.setAttribute(marker, 'true');
    script.addEventListener('load', () => {
      script.dataset.loaded = 'true';
      resolve();
    }, { once: true });
    script.addEventListener('error', reject, { once: true });
    document.body.appendChild(script);
  });
}

export function App() {
  const [runtimeReady, setRuntimeReady] = useState(false);
  const [session, setSession] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [runtimeError, setRuntimeError] = useState('');
  const [avatarBuilderOpen, setAvatarBuilderOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        await loadScript('/legacy/core.js', 'data-legacy-core');
        await loadScript('/legacy/actions/agenda.js', 'data-legacy-agenda-actions');
        await loadScript('/legacy/actions/finance.js', 'data-legacy-finance-actions');
        await loadScript('/legacy/actions/clients.js', 'data-legacy-clients-actions');
        await loadScript('/legacy/actions/team.js', 'data-legacy-team-actions');
        await loadScript('/legacy/actions/services.js', 'data-legacy-services-actions');
        await loadScript('/legacy/actions/settings.js', 'data-legacy-settings-actions');
        await loadScript('/legacy/actions/copilot.js', 'data-legacy-copilot-actions');
        await loadScript('/app.js', 'data-legacy-frontend');
        await loadScript('/glass-fx.js', 'data-glass-effects');
        if (!active) return;
        setRuntimeReady(true);
        const response = await fetch('/api/auth/me', { credentials: 'same-origin' });
        if (response.ok) {
          const data = await response.json();
          if (active) setSession(data);
        }
      } catch (error) {
        if (active) setRuntimeError(error.message || 'Não foi possível inicializar a aplicação.');
      } finally {
        if (active) setCheckingSession(false);
      }
    }
    initialize();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const openAvatarBuilder = () => setAvatarBuilderOpen(true);
    window.addEventListener('salaon:avatar-edit', openAvatarBuilder);
    return () => window.removeEventListener('salaon:avatar-edit', openAvatarBuilder);
  }, []);

  useEffect(() => {
    const clearLegacyWorkspace = () => {
      document.getElementById('app')?.replaceChildren();
      setSession(null);
      setAvatarBuilderOpen(false);
    };
    const handleLogout = clearLegacyWorkspace;
    const handleExpired = clearLegacyWorkspace;
    window.addEventListener('salaon:logout', handleLogout);
    window.addEventListener('salaon:session-expired', handleExpired);
    return () => {
      window.removeEventListener('salaon:logout', handleLogout);
      window.removeEventListener('salaon:session-expired', handleExpired);
    };
  }, []);

  return (
    <>
      <GlassScene />
      <ToastRegion />
      <main id="app" className="app-root">
        {checkingSession ? (
          <section className="login-shell glass-card" aria-live="polite">
            <div className="login-panel"><p className="eyebrow">SalaON</p><h2>Preparando seu espaço…</h2></div>
          </section>
        ) : runtimeError ? (
          <section className="login-shell glass-card"><div className="login-panel"><h2>Não foi possível iniciar</h2><p className="error-text">{runtimeError}</p></div></section>
        ) : session && runtimeReady ? (
          <LegacyWorkspace session={session} />
        ) : (
          <AuthPage onAuthenticated={setSession} />
        )}
      </main>
      <ModalHost />
      {avatarBuilderOpen && session?.user ? (
        <AvatarBuilder
          user={session.user}
          onClose={() => setAvatarBuilderOpen(false)}
          onSave={(avatar) => window.dispatchEvent(new CustomEvent('salaon:avatar-updated', {
            detail: { userId: session.user.id, avatar },
          }))}
        />
      ) : null}
    </>
  );
}
