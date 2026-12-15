import React, { useEffect, useState } from 'react';
import {
  AVATAR_HAIR_COLORS,
  AVATAR_OUTFITS,
  AVATAR_SKINS,
  AvatarPortrait,
  readAvatar,
  writeAvatar,
} from './Avatar.jsx';

const skinLabels = ['Claro', 'Bege', 'Caramelo', 'Castanho', 'Retinto'];
const hairLabels = ['Preto', 'Castanho', 'Chocolate', 'Mel', 'Ameixa'];
const outfitLabels = ['Ametista', 'Lavanda', 'Uva', 'Orquídea'];
const hairStyles = [
  { id: 'curto', label: 'Curto' },
  { id: 'longo', label: 'Longo' },
  { id: 'cacheado', label: 'Cacheado' },
];

function ColorOptions({ label, colors, names, value, onChange }) {
  return (
    <fieldset className="avatar-option-group">
      <legend>{label}</legend>
      <div className="avatar-color-options">
        {colors.map((color, index) => (
          <button
            className={`avatar-color-option ${value === color ? 'selected' : ''}`}
            type="button"
            key={color}
            aria-label={names[index]}
            aria-pressed={value === color}
            title={names[index]}
            style={{ '--avatar-option-color': color }}
            onClick={() => onChange(color)}
          >
            <span />
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function AvatarBuilder({ user, onClose, onSave }) {
  const [avatar, setAvatar] = useState(() => readAvatar(user));
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  function update(key, value) {
    setAvatar((current) => ({ ...current, [key]: value }));
    setMessage('');
  }

  async function save() {
    setSaving(true);
    setMessage('');
    try {
      const api = window.SalaONLegacyCore?.api;
      if (!api) throw new Error('Não foi possível conectar ao perfil agora. Tente novamente.');
      await api('/api/profile/avatar', { method: 'PUT', body: avatar });
      writeAvatar(user, avatar);
      onSave(avatar);
      onClose();
    } catch (error) {
      setMessage(error.message || 'Não foi possível salvar seu avatar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="avatar-builder-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section
        className="avatar-builder glass-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="avatar-builder-title"
      >
        <header className="avatar-builder-header">
          <div>
            <p className="eyebrow">SEU PERSONAGEM SALAON</p>
            <h2 id="avatar-builder-title">Crie seu avatar</h2>
            <p>Escolha os detalhes que representam você.</p>
          </div>
          <button className="avatar-builder-close" type="button" onClick={onClose} aria-label="Fechar personalização" autoFocus disabled={saving}>×</button>
        </header>

        <div className="avatar-builder-content">
          <div className="avatar-builder-preview-card">
            <div className="avatar-builder-preview"><AvatarPortrait avatar={avatar} name={user?.name} /></div>
            <strong>{user?.name || 'Seu perfil'}</strong>
            <span>Prévia do perfil</span>
          </div>

          <div className="avatar-builder-controls">
            <ColorOptions label="Tom de pele" colors={AVATAR_SKINS} names={skinLabels} value={avatar.skin} onChange={(value) => update('skin', value)} />
            <ColorOptions label="Cor do cabelo" colors={AVATAR_HAIR_COLORS} names={hairLabels} value={avatar.hair} onChange={(value) => update('hair', value)} />

            <fieldset className="avatar-option-group">
              <legend>Estilo de cabelo</legend>
              <div className="avatar-style-options">
                {hairStyles.map((style) => (
                  <button
                    className={`avatar-style-option ${avatar.hairStyle === style.id ? 'selected' : ''}`}
                    type="button"
                    key={style.id}
                    aria-pressed={avatar.hairStyle === style.id}
                    onClick={() => update('hairStyle', style.id)}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <ColorOptions label="Cor da roupa" colors={AVATAR_OUTFITS} names={outfitLabels} value={avatar.outfit} onChange={(value) => update('outfit', value)} />

            <label className="avatar-glasses-toggle">
              <input type="checkbox" checked={avatar.glasses} onChange={(event) => update('glasses', event.target.checked)} />
              <span className="avatar-toggle-track"><i /></span>
              <span>Adicionar óculos</span>
            </label>
          </div>
        </div>

        <footer className="avatar-builder-footer">
          <p role="status" aria-live="polite">{message}</p>
          <div>
            <button className="button secondary" type="button" onClick={onClose} disabled={saving}>Cancelar</button>
            <button className="button primary" type="button" onClick={save} disabled={saving}>{saving ? 'Salvando…' : 'Salvar avatar'}</button>
          </div>
        </footer>
      </section>
    </div>
  );
}
