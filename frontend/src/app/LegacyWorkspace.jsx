import React, { useEffect } from 'react';

export function LegacyWorkspace({ session }) {
  useEffect(() => {
    if (!window.SalaONLegacy) return;
    window.SalaONLegacy.start(session);
  }, [session]);

  return null;
}
