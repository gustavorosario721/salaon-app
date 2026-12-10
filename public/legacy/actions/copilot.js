/* Ações de interação do Copilot. */
(function registerCopilotActions(global) {
  'use strict';
  const supportedActions = new Set(['ask-suggestion']);
  async function handle(action, context) {
    if (action === 'ask-suggestion') {
      const question = document.getElementById('copilot-question'), form = document.getElementById('copilot-form');
      if (!question || !form) throw new Error('O formulário do Copiloto não está disponível.');
      question.value = context.b.dataset.question || '';
      form.requestSubmit();
    }
  }
  global.SalaONLegacyActions = global.SalaONLegacyActions || {};
  global.SalaONLegacyActions.copilot = { handles:(action) => supportedActions.has(action), handle };
})(window);
