import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { AppHeader } from '../modules/shell/AppHeader.jsx';

export function LegacyWorkspace({ session }) {
  useEffect(() => {
    let headerRoot = null;

    function mountHeader() {
      const target = document.getElementById('main-header');
      const bridge = window.SalaONLegacy;
      if (!target || !bridge?.getHeaderSnapshot) return;

      headerRoot?.unmount();
      const snapshot = bridge.getHeaderSnapshot();
      headerRoot = createRoot(target);
      headerRoot.render(
        <AppHeader
          pages={snapshot.pages}
          currentPage={snapshot.page}
          user={snapshot.user}
          roleLabel={snapshot.roleLabel}
          themePreference={snapshot.themePreference}
          onNavigate={(page) => bridge.navigate(page)}
          onThemeChange={(preference) => bridge.setTheme(preference)}
          onNotifications={() => bridge.showNotifications()}
          onProfile={() => bridge.showProfile()}
          onLogout={() => bridge.logout()}
        />,
      );
    }

    window.addEventListener('salaon:workspace-rendered', mountHeader);
    window.SalaONLegacy.start(session);

    return () => {
      window.removeEventListener('salaon:workspace-rendered', mountHeader);
      headerRoot?.unmount();
    };
  }, [session]);

  return null;
}
