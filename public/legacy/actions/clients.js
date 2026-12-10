/* Handlers do domínio clientes; preserva validações, API e histórico. */
(function registerClientActions(global) {
  'use strict';
  const supportedActions = new Set(['new-client','edit-client','deactivate-client','client-history']);
  async function handle(action, context) {
    const { api, id, openForm, loadPage, toast, openStatic, today, dateBR, esc, money, appointmentStatusLabel } = context;
    if (action === 'new-client' || action === 'edit-client') {
      let item = null;
      if (action === 'edit-client') item = (await api('/api/clients')).find((x) => x.id === id);
      const fields = [
        { name:'name', label:'Nome', type:'text', maxlength:120 },
        { name:'phone', label:'Telefone', type:'tel', required:false, maxlength:40 },
        { name:'email', label:'E-mail', type:'email', required:false, maxlength:160 },
        { name:'notes', label:'Observações úteis', type:'textarea', required:false, wide:true, maxlength:1000 },
        { name:'consent_contact', label:'Tenho consentimento para contato por telefone ou mensagem', type:'checkbox', help:'Guarde apenas quando a cliente tiver autorizado.' }
      ];
      openForm(item ? 'Editar cliente' : 'Cadastrar cliente', fields, item || {}, async (v) => {
        await api('/api/clients' + (item ? '/' + item.id : ''), { method:item ? 'PUT' : 'POST', body:v });
        toast(item ? 'Cadastro atualizado.' : 'Cliente cadastrada.');
        await loadPage();
      });
      return;
    }
    if (action === 'deactivate-client') {
      if (!confirm('Desativar este cadastro? O histórico de atendimentos será preservado.')) return;
      await api('/api/clients/' + id, { method:'DELETE', body:{} });
      toast('Cadastro desativado.');
      await loadPage();
      return;
    }
    if (action === 'client-history') {
      const [clients, appts] = await Promise.all([api('/api/clients'), api('/api/appointments?from=0000-01-01&to=' + today())]);
      const client = clients.find((x) => x.id === id), rows = appts.filter((x) => x.client_id === id);
      openStatic('Histórico de ' + (client ? client.name : 'cliente'), rows.length
        ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Data</th><th>Serviço</th><th>Profissional</th><th>Status</th><th>Valor</th></tr></thead><tbody>' + rows.map((x) => '<tr><td>' + dateBR(x.starts_at) + '</td><td>' + esc(x.service_names || '—') + '</td><td>' + esc(x.professional_name || '—') + '</td><td>' + appointmentStatusLabel(x.status) + '</td><td>' + money(x.total_cents) + '</td></tr>').join('') + '</tbody></table></div>'
        : '<div class="empty-state">Ainda não há atendimentos associados.</div>', 'Dados operacionais deste salão.');
      return;
    }
  }
  global.SalaONLegacyActions = global.SalaONLegacyActions || {};
  global.SalaONLegacyActions.clients = { handles:(action) => supportedActions.has(action), handle };
})(window);
