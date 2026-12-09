import React from 'react';

export function ModalHost() {
  function handleClick(event) {
    const dialog = event.currentTarget;
    if (event.target === dialog || event.target.closest('[data-close-modal]')) dialog.close();
  }

  return (
    <dialog id="modal" className="modal glass-card" aria-labelledby="modal-title" onClick={handleClick}>
      <div id="modal-content" />
    </dialog>
  );
}
