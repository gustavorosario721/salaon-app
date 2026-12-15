import React from 'react';

/**
 * Decorative spatial environment for the SalaON Liquid Glass interface.
 * Every element is aria-hidden and pointer-inert; the scene never participates
 * in application state or business interactions.
 */
export function GlassScene() {
  return (
    <div className="glass-scene" aria-hidden="true">
      <i className="scene-orb scene-orb-primary" />
      <i className="scene-orb scene-orb-secondary" />
      <i className="scene-orb scene-orb-tertiary" />

      <div className="spatial-layer">
        <i className="glass-lens glass-lens-one" />
        <i className="glass-lens glass-lens-two" />
        <i className="glass-lens glass-lens-three" />

        <i className="spatial-object spatial-sphere spatial-sphere-large" />
        <i className="spatial-object spatial-sphere spatial-sphere-small" />
        <i className="spatial-object spatial-ring spatial-ring-one" />
        <i className="spatial-object spatial-ring spatial-ring-two" />
        <i className="spatial-object spatial-crystal spatial-crystal-one" />
        <i className="spatial-object spatial-crystal spatial-crystal-two" />
        <i className="spatial-object spatial-particle spatial-particle-one" />
        <i className="spatial-object spatial-particle spatial-particle-two" />
        <i className="spatial-object spatial-particle spatial-particle-three" />
        <i className="spatial-object spatial-particle spatial-particle-four" />
      </div>

      <i className="cursor-light" />
    </div>
  );
}
