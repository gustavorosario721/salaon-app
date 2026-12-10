/* Handlers do domínio equipe. */
(function registerTeamActions(global) {
  'use strict';
  const supportedActions = new Set(['new-professional','edit-professional','deactivate-professional']);
  async function handle(action, context) {
    const { api, id, openForm, loadPage, toast } = context;
    if (action === 'new-professional' || action === 'edit-professional') {
      const [people, services] = await Promise.all([api('/api/professionals'), api('/api/services')]);
      const item = action === 'edit-professional' ? people.find((x) => x.id === id) : null;
      openForm(item ? 'Editar profissional' : 'Adicionar profissional', [
        { name:'name', label:'Nome', type:'text' }, { name:'email', label:'E-mail', type:'email', required:false },
        { name:'phone', label:'Telefone', type:'tel', required:false },
        { name:'default_commission_bps', label:'Comissão padrão (%)', type:'number', min:0, max:100, step:0.01 },
        { name:'service_ids', label:'Serviços habilitados', type:'multi', required:false, wide:true, options:services.filter((x) => x.active).map((x) => [String(x.id), x.name]) }
      ], item ? Object.assign({}, item, { default_commission_bps:(item.default_commission_bps || 0) / 100, service_ids:(item.service_ids || []).map(String) }) : { default_commission_bps:40, service_ids:services.filter((x) => x.active).map((x) => String(x.id)) }, async (v) => {
        v.default_commission_bps = Math.round(Number(v.default_commission_bps || 0) * 100);
        await api('/api/professionals' + (item ? '/' + item.id : ''), { method:item ? 'PUT' : 'POST', body:v });
        toast('Equipe atualizada.'); await loadPage();
      });
      return;
    }
    if (action === 'deactivate-professional') {
      if (!confirm('Desativar esta profissional? O acesso vinculado será encerrado e o histórico ficará preservado.')) return;
      await api('/api/professionals/' + id, { method:'DELETE', body:{} });
      toast('Profissional e acesso vinculado desativados.'); await loadPage();
    }
  }
  global.SalaONLegacyActions = global.SalaONLegacyActions || {};
  global.SalaONLegacyActions.team = { handles:(action) => supportedActions.has(action), handle };
})(window);
