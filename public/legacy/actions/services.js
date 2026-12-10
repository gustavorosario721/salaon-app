/* Handlers do catálogo de serviços. */
(function registerServiceActions(global) {
  'use strict';
  const supportedActions = new Set(['new-service','edit-service','deactivate-service']);
  async function handle(action, context) {
    const { api, id, openForm, loadPage, toast, moneyInput } = context;
    if (action === 'new-service' || action === 'edit-service') {
      let item = null;
      if (action === 'edit-service') item = (await api('/api/services')).find((x) => x.id === id);
      openForm(item ? 'Editar serviço' : 'Cadastrar serviço', [
        { name:'name', label:'Nome do serviço', type:'text' }, { name:'category', label:'Categoria', type:'text' },
        { name:'duration_minutes', label:'Duração (minutos)', type:'number', min:5, max:1440 },
        { name:'price', label:'Preço em reais', type:'number', min:0.01, step:0.01 },
        { name:'commission_bps', label:'Comissão (%)', type:'number', min:0, max:100, step:0.01 }
      ], item ? { ...item, price:moneyInput(item.price_cents), commission_bps:item.commission_bps / 100 } : { category:'Geral', duration_minutes:60, commission_bps:40 }, async (v) => {
        v.commission_bps = Math.round(Number(v.commission_bps || 0) * 100);
        await api('/api/services' + (item ? '/' + item.id : ''), { method:item ? 'PUT' : 'POST', body:v });
        toast('Catálogo atualizado.'); await loadPage();
      });
      return;
    }
    if (action === 'deactivate-service') {
      if (!confirm('Arquivar este serviço para novos atendimentos? O histórico permanecerá.')) return;
      await api('/api/services/' + id, { method:'DELETE', body:{} });
      toast('Serviço arquivado.'); await loadPage();
    }
  }
  global.SalaONLegacyActions = global.SalaONLegacyActions || {};
  global.SalaONLegacyActions.services = { handles:(action) => supportedActions.has(action), handle };
})(window);
