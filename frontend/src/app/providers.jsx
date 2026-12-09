import React from 'react';

// Ponto de composição para providers globais futuros. Nenhuma dependência
// de autenticação externa é inicializada nesta etapa.
export function AppProviders({ children }) {
  return children;
}
