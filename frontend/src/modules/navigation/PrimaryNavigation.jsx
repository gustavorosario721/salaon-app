import React from 'react';

const groups = [
  { label: 'Painel', ids: ['dashboard'] },
  { label: 'Rotina', ids: ['agenda', 'clients', 'team', 'services'] },
  { label: 'Gestão', ids: ['finance', 'reports', 'copilot'] },
  { label: 'Salão', ids: ['settings'] },
];

export function PrimaryNavigation({ pages, currentPage, onNavigate }) {
  return groups.map((group) => {
    const items = pages.filter((page) => group.ids.includes(page[0]));
    if (!items.length) return null;

    return (
      <div className="nav-cluster" role="group" aria-label={group.label} key={group.label}>
        <span className="nav-group-title">{group.label}</span>
        {items.map(([id, icon, label]) => {
          const iconMarkup = window.SalaONLegacyCore?.svgIcon(icon) || '';
          return (
            <button
              className={`nav-link ${currentPage === id ? 'active' : ''}`}
              data-page={id}
              aria-label={label}
              title={label}
              aria-current={currentPage === id ? 'page' : undefined}
              type="button"
              key={id}
              onClick={() => onNavigate(id)}
            >
              <span className="nav-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: iconMarkup }} />
              <span className="nav-label">{label}</span>
            </button>
          );
        })}
      </div>
    );
  });
}
