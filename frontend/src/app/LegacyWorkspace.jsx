import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { AppHeader } from '../modules/shell/AppHeader.jsx';
import { DashboardPage } from '../modules/pages/DashboardPage.jsx';
import { ClientsPage } from '../modules/pages/ClientsPage.jsx';
import { ServicesPage } from '../modules/pages/ServicesPage.jsx';
import { TeamPage } from '../modules/pages/TeamPage.jsx';

const reactPages = {
  dashboard: DashboardPage,
  clients: ClientsPage,
  services: ServicesPage,
  team: TeamPage,
};

export function LegacyWorkspace({ session }) {
  useEffect(() => {
    let headerRoot = null;
    let pageRoot = null;
    let pageRootTarget = null;

    function unmountPage() {
      pageRoot?.unmount();
      pageRoot = null;
      pageRootTarget = null;
    }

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
          onAvatarEdit={() => window.dispatchEvent(new CustomEvent('salaon:avatar-edit'))}
          onLogout={() => bridge.logout()}
        />,
      );
    }

    function mountReactPage(event) {
      const Page = reactPages[event.detail?.page];
      const target = document.getElementById('page-content');
      const bridge = window.SalaONLegacy;
      if (!Page || !target || !bridge?.bindPageActions) return;
      if (pageRootTarget !== target) {
        unmountPage();
        pageRootTarget = target;
        pageRoot = createRoot(target);
      }
      bridge.bindPageActions(target);
      pageRoot.render(<Page key={event.detail.key || event.detail.page} />);
    }

    window.addEventListener('salaon:workspace-rendered', mountHeader);
    window.addEventListener('salaon:workspace-rendered', unmountPage);
    window.addEventListener('salaon:react-page', mountReactPage);
    window.addEventListener('salaon:legacy-page', unmountPage);
    window.SalaONLegacy.start(session);

    return () => {
      window.removeEventListener('salaon:workspace-rendered', mountHeader);
      window.removeEventListener('salaon:workspace-rendered', unmountPage);
      window.removeEventListener('salaon:react-page', mountReactPage);
      window.removeEventListener('salaon:legacy-page', unmountPage);
      headerRoot?.unmount();
      unmountPage();
    };
  }, [session]);

  return null;
}
