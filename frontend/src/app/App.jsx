import React, { useEffect } from 'react';

function LegacyFrontendBridge() {
  useEffect(() => {
    if (!document.querySelector('script[data-legacy-frontend]')) {
      const legacyScript = document.createElement('script');
      legacyScript.src = '/app.js';
      legacyScript.async = false;
      legacyScript.dataset.legacyFrontend = 'true';
      document.body.appendChild(legacyScript);
    }

    if (!document.querySelector('script[data-glass-effects]')) {
      const glassEffects = document.createElement('script');
      glassEffects.src = '/glass-fx.js';
      glassEffects.async = false;
      glassEffects.dataset.glassEffects = 'true';
      document.body.appendChild(glassEffects);
    }
  }, []);

  return (
    <>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
        <defs>
          <filter id="salaon-lens" x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.01" numOctaves="2" seed="11" result="noise" />
            <feGaussianBlur in="noise" stdDeviation="3" result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale="22" xChannelSelector="R" yChannelSelector="G" result="dr" />
            <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale="17" xChannelSelector="R" yChannelSelector="G" result="dg" />
            <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale="12" xChannelSelector="R" yChannelSelector="G" result="db" />
            <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" />
          </filter>
        </defs>
      </svg>
      <div className="glass-scene" aria-hidden="true">
        <i className="orb orb-1" /><i className="orb orb-2" /><i className="orb orb-3" /><i className="orb orb-4" /><i className="orb orb-5" />
        <i className="lens lens-1" /><i className="lens lens-2" /><i className="lens lens-3" /><i className="cursor-light" />
      </div>
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />
      <div id="toast-region" className="toast-region" aria-live="polite" />
      <main id="app" className="app-root" />
      <dialog id="modal" className="modal glass-card" aria-labelledby="modal-title">
        <div id="modal-content" />
      </dialog>
    </>
  );
}

export function App() {
  return <LegacyFrontendBridge />;
}
