'use strict';

// Catálogo base do SalaON. Os valores dos serviços tradicionais foram
// recuperados de uma versão anterior do próprio projeto. Os quatro serviços
// de unhas adicionados ao catálogo usam os valores de referência já definidos
// para o estúdio. Duração e comissão são padrões editáveis pela gestão.
const serviceCatalog = [
  // Cabelos
  { name: 'Escova + Prancha', category: 'Cabelos', duration_minutes: 60, price_cents: 4000, commission_bps: 3000 },
  { name: 'Escova + Babyliss', category: 'Cabelos', duration_minutes: 75, price_cents: 7000, commission_bps: 3000 },
  { name: 'Hidratação + Escova', category: 'Cabelos', duration_minutes: 90, price_cents: 8000, commission_bps: 3000 },
  { name: 'Corte', category: 'Cabelos', duration_minutes: 45, price_cents: 4000, commission_bps: 3000 },
  { name: 'Coloração', category: 'Cabelos', duration_minutes: 120, price_cents: 10000, commission_bps: 3000 },
  { name: 'Mechas', category: 'Cabelos', duration_minutes: 180, price_cents: 35000, commission_bps: 3000 },
  { name: 'Progressiva', category: 'Cabelos', duration_minutes: 180, price_cents: 15000, commission_bps: 3000 },
  { name: 'Botox Capilar', category: 'Cabelos', duration_minutes: 120, price_cents: 12000, commission_bps: 3000 },
  { name: 'Fitagem', category: 'Cabelos', duration_minutes: 60, price_cents: 5000, commission_bps: 3000 },

  // Sobrancelhas e cílios
  { name: 'Design Sobrancelhas', category: 'Sobrancelhas', duration_minutes: 30, price_cents: 3000, commission_bps: 5000 },
  { name: 'Design com Henna', category: 'Sobrancelhas', duration_minutes: 45, price_cents: 4000, commission_bps: 5000 },
  { name: 'Cílios Postiços', category: 'Cílios', duration_minutes: 30, price_cents: 3500, commission_bps: 5000 },
  { name: 'Cílios Tufinhos', category: 'Cílios', duration_minutes: 45, price_cents: 4700, commission_bps: 5000 },

  // Depilação
  { name: 'Buço', category: 'Depilação', duration_minutes: 15, price_cents: 1200, commission_bps: 4000 },
  { name: 'Buço Completo', category: 'Depilação', duration_minutes: 20, price_cents: 2000, commission_bps: 4000 },
  { name: 'Axilas', category: 'Depilação', duration_minutes: 30, price_cents: 2500, commission_bps: 4000 },
  { name: 'Meia Perna', category: 'Depilação', duration_minutes: 45, price_cents: 5000, commission_bps: 4000 },
  { name: 'Decote', category: 'Depilação', duration_minutes: 45, price_cents: 5000, commission_bps: 4000 },

  // Unhas — catálogo anterior + especialidades do estúdio
  { name: 'Manicure', category: 'Unhas', duration_minutes: 45, price_cents: 2500, commission_bps: 5000 },
  { name: 'Pedicure', category: 'Unhas', duration_minutes: 45, price_cents: 2500, commission_bps: 5000 },
  { name: 'SPA dos Pés', category: 'Unhas', duration_minutes: 60, price_cents: 3500, commission_bps: 5000 },
  { name: 'Reposição', category: 'Unhas', duration_minutes: 60, price_cents: 5000, commission_bps: 5000 },
  { name: 'Remoção de Calos', category: 'Unhas', duration_minutes: 40, price_cents: 4000, commission_bps: 5000 },
  { name: 'Molde F1', category: 'Unhas', duration_minutes: 180, price_cents: 10000, commission_bps: 5000 },
  { name: 'Manutenção', category: 'Unhas', duration_minutes: 120, price_cents: 8500, commission_bps: 5000 },
  { name: 'Banho de gel', category: 'Unhas', duration_minutes: 90, price_cents: 6500, commission_bps: 5000 },
  { name: 'Blindagem', category: 'Unhas', duration_minutes: 75, price_cents: 4000, commission_bps: 5000 },

  // Make
  { name: 'Maquiagem', category: 'Make', duration_minutes: 90, price_cents: 12000, commission_bps: 4000 },
  { name: 'Penteado', category: 'Make', duration_minutes: 90, price_cents: 10000, commission_bps: 4000 },
];

const defaultPaymentMethods = [
  'Pix',
  'Cartão de crédito',
  'Cartão de débito',
  'Dinheiro',
  'Transferência bancária',
];

module.exports = { serviceCatalog, defaultPaymentMethods };
