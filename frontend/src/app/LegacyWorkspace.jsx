import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { PrimaryNavigation } from '../modules/navigation/PrimaryNavigation.jsx';

export function LegacyWorkspace({ session }) {
  useEffect(() => {
    let navigationRoot = null;

    function mountNavigation() {
      const target = document.getElementById('main-nav');
      const bridge = window.SalaONLegacy;
      if (!target || !bridge?.getNavigationSnapshot) return;

      navigationRoot?.unmount();
      const snapshot = bridge.getNavigationSnapshot();
      navigationRoot = createRoot(target);
      navigationRoot.render(
        <PrimaryNavigation
          pages={snapshot.pages}
          currentPage={snapshot.page}
          onNavigate={(page) => bridge.navigate(page)}
        />,
      );
    }

    window.addEventListener('salaon:workspace-rendered', mountNavigation);
    window.SalaONLegacy.start(session);

    return () => {
      window.removeEventListener('salaon:workspace-rendered', mountNavigation);
      navigationRoot?.unmount();
    };
  }, [session]);

  return null;
}
