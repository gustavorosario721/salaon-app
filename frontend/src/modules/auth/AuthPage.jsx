import React, { useState } from 'react';

export function AuthPage({ onAuthenticated }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Não foi possível entrar. Confira seus dados.');
      onAuthenticated(data);
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível conectar ao SalaON.');
    } finally {
      setSubmitting(false);
    }
  }

  function openRecovery() {
    window.SalaONLegacy?.showRecovery?.();
  }

  return (
    <section className="login-shell glass-card">
      <div className="login-art">
        <span className="brand-symbol-frame">
          <img src="/assets/salaon-symbol.jpg" alt="Logo SalaON" />
        </span>
        <p className="eyebrow">Cuidado com o negócio</p>
        <h1>Seu salão em sintonia.</h1>
        <p className="login-copy">Agenda, equipe e resultados em um espaço pensado para a beleza do seu negócio.</p>
        <div className="login-orbit orbit-a" />
        <div className="login-orbit orbit-b" />
        <div className="login-glass-note"><span className="live-dot" />Gestão clara para cada pessoa do salão</div>
      </div>
      <div className="login-panel">
        <div className="mobile-brand">
          <span className="brand-symbol-frame small"><img src="/assets/salaon-symbol.jpg" alt="" /></span>
          <span className="brand-name brand-wordmark-text" aria-label="SalaON">Sala<span>ON</span></span>
        </div>
        <p className="eyebrow">Bem-vinda ao SalaON</p>
        <h2>Entrar na sua conta</h2>
        <p className="muted">Acesse seu espaço com segurança.</p>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            E-mail
            <input
              name="email"
              type="email"
              autoComplete="username"
              placeholder="voce@seusalao.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            Senha
            <span className="password-field">
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Sua senha"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                className="password-toggle"
                type="button"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? 'Ocultar' : 'Mostrar'}
              </button>
            </span>
          </label>
          <button className="button primary full" type="submit" disabled={submitting}>
            {submitting ? 'Entrando…' : <>Entrar <span aria-hidden="true">→</span></>}
          </button>
        </form>
        <button className="login-recovery" type="button" onClick={openRecovery}>Esqueceu a senha?</button>
        <p className="login-help">Cada pessoa usa seu próprio perfil. A dona cadastra a equipe em Configurações → Acessos e papéis.</p>
        <p className="error-text" role="alert">{error}</p>
      </div>
    </section>
  );
}
