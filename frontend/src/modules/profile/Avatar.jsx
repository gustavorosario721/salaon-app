import React, { useId } from 'react';

export const AVATAR_SKINS = ['#f4d4bf', '#e5b694', '#c98562', '#935b46', '#5e3b32'];
export const AVATAR_HAIR_COLORS = ['#2a2028', '#5b3a2d', '#8c5a32', '#c18a4d', '#72517d'];
export const AVATAR_OUTFITS = ['#7c3aed', '#a78bfa', '#553477', '#d6c3f4'];

export const DEFAULT_AVATAR = {
  skin: AVATAR_SKINS[1],
  hair: AVATAR_HAIR_COLORS[0],
  hairStyle: 'curto',
  outfit: AVATAR_OUTFITS[0],
  glasses: false,
};

export function avatarStorageKey(user) {
  const identity = user?.id || user?.email || user?.name || 'visitante';
  return `salaon-avatar:${String(identity).trim().toLocaleLowerCase('pt-BR')}`;
}

export function readAvatar(user) {
  try {
    const saved = JSON.parse(localStorage.getItem(avatarStorageKey(user)) || 'null');
    return saved ? { ...DEFAULT_AVATAR, ...saved } : DEFAULT_AVATAR;
  } catch {
    return DEFAULT_AVATAR;
  }
}

export function writeAvatar(user, avatar) {
  try {
    localStorage.setItem(avatarStorageKey(user), JSON.stringify(avatar));
    return true;
  } catch {
    return false;
  }
}

export function AvatarPortrait({ avatar = DEFAULT_AVATAR, name = '', className = '' }) {
  const gradientId = `avatar-bg-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const hair = avatar.hair || DEFAULT_AVATAR.hair;
  const skin = avatar.skin || DEFAULT_AVATAR.skin;
  const outfit = avatar.outfit || DEFAULT_AVATAR.outfit;
  const style = avatar.hairStyle || DEFAULT_AVATAR.hairStyle;

  return (
    <svg
      className={`avatar-portrait ${className}`.trim()}
      viewBox="0 0 100 100"
      role={name ? 'img' : undefined}
      aria-label={name ? `Avatar de ${name}` : undefined}
      aria-hidden={name ? undefined : true}
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6efff" />
          <stop offset="1" stopColor="#bea2e9" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="50" fill={`url(#${gradientId})`} />
      <circle cx="18" cy="19" r="11" fill="rgba(255,255,255,.24)" />
      <path d="M41 68h18v15H41z" fill={skin} />
      {style === 'longo' && <path d="M23 43c-5 15-4 36 2 47l12 2 1-25h24l2 25 12-2c6-12 7-33 2-48z" fill={hair} />}
      {style === 'cacheado' && <path d="M25 47c-8 13-6 29-1 41h13l1-20h24l1 20h13c5-12 7-28-1-41z" fill={hair} />}
      <ellipse cx="50" cy="47" rx="25" ry="29" fill={skin} />
      <path d="M25 43c0-18 10-29 26-29 15 0 25 10 25 27-8-1-14-5-18-11-8 8-18 12-33 13z" fill={hair} />
      {style === 'curto' && <path d="M27 38c4-16 14-23 26-23 13 0 21 8 22 20-8 1-15-3-20-9-7 8-16 12-28 12z" fill={hair} />}
      {style === 'longo' && <path d="M26 40c-5 20-1 39 5 48l6 1-2-31c-3-5-5-11-5-19zM74 40c5 20 1 39-5 48l-6 1 2-31c3-5 5-11 5-19z" fill={hair} />}
      {style === 'cacheado' && [
        [28, 32, 8], [37, 22, 8], [49, 18, 9], [62, 22, 8], [72, 32, 8],
        [27, 43, 7], [73, 43, 7],
      ].map(([cx, cy, radius]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={radius} fill={hair} />)}
      <path d="M39 48h.1M61 48h.1" stroke="#352630" strokeWidth="4" strokeLinecap="round" />
      <path d="M50 49v8" stroke="#9a5e4c" strokeOpacity=".5" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M43 61q7 6 14 0" fill="none" stroke="#934e5d" strokeWidth="2" strokeLinecap="round" />
      {avatar.glasses && (
        <g fill="none" stroke="#4c3b58" strokeWidth="2.4">
          <rect x="31" y="42" width="15" height="12" rx="5" />
          <rect x="54" y="42" width="15" height="12" rx="5" />
          <path d="M46 47h8M30 46l-4-2M70 46l4-2" />
        </g>
      )}
      <path d="M15 100c3-16 14-25 35-25s32 9 35 25" fill={outfit} />
      <path d="M43 77l7 7 7-7" fill="none" stroke="rgba(255,255,255,.72)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
