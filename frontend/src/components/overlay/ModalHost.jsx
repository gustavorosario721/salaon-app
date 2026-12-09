import React from 'react';

export function ModalHost() {
  return (
    <dialog id="modal" className="modal glass-card" aria-labelledby="modal-title">
      <div id="modal-content" />
    </dialog>
  );
}
