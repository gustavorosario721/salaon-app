/* Handlers de configurações do salão e gestão de acessos. */
(function registerSettingsActions(global) {
  'use strict';
  const supportedActions = new Set(['save-settings','new-user','reset-user-password','deactivate-user']);
  async function handle(action, context) {
    const { api, id, openForm, loadPage, toast, applyBrandColor, modalContent } = context;
    if (action === 'save-settings') {
      const fd = new FormData(document.getElementById('settings-form')), days = ['mon','tue','wed','thu','fri','sat','sun'], hours = {};
      for (const day of days) hours[day] = { enabled:fd.has(day + '_enabled'), from:fd.get(day + '_from'), to:fd.get(day + '_to') };
      const brandColor = fd.get('brand_color') || 'violet';
      await api('/api/settings', { method:'PUT', body:{ name:fd.get('salon_name'), opening_hours:hours, booking_enabled:fd.has('booking_enabled'), brand_color:brandColor, whatsapp_phone:fd.get('whatsapp_phone'), instagram_url:fd.get('instagram_url') } });
      applyBrandColor(brandColor, true); toast('Configurações do salão salvas.'); await loadPage(); return;
    }
    if (action === 'new-user') {
      const pros = await api('/api/professionals');
      openForm('Criar acesso da equipe', [
        { name:'name', label:'Nome da pessoa', type:'text' }, { name:'email', label:'E-mail de acesso', type:'email' },
        { name:'role', label:'Perfil de acesso', type:'select', options:[['owner','Dona do salão'],['reception','Recepção'],['professional','Profissional']] },
        { name:'professional_id', label:'Vincular à profissional', type:'select', required:false, placeholder:'Selecione o cadastro da equipe', options:pros.filter((x) => x.active).map((x) => [String(x.id), x.name]) },
        { name:'password', label:'Senha inicial (mínimo 6 caracteres)', type:'password', minlength:6 }
      ], { role:'reception' }, async (v) => {
        await api('/api/users', { method:'POST', body:v }); toast('Acesso criado. A pessoa deverá trocar a senha ao entrar.'); await loadPage();
      }, 'Cada pessoa entra com o próprio e-mail. Profissionais precisam estar vinculadas ao cadastro da equipe; recepção não vê os dados financeiros da dona.');
      const role = modalContent.querySelector('[name=role]'), professional = modalContent.querySelector('[name=professional_id]'), field = professional.closest('.field');
      const sync = () => { const required = role.value === 'professional'; field.hidden = !required; professional.disabled = !required; professional.required = required; if (!required) professional.value = ''; };
      role.addEventListener('change', sync); sync(); return;
    }
    if (action === 'reset-user-password') {
      const users = await api('/api/users'), user = users.find((entry) => entry.id === id);
      openForm('Redefinir acesso de ' + (user?.name || 'usuário'), [{ name:'password', label:'Senha temporária (mínimo 6 caracteres)', type:'password', minlength:6 }], {}, async (value) => {
        await api('/api/users/' + id + '/reset-password', { method:'POST', body:{ password:value.password } });
        toast('Senha redefinida. Compartilhe por canal seguro; a próxima entrada exigirá troca.'); await loadPage();
      }, 'A pessoa deverá definir uma nova senha ao entrar. Compartilhe a senha temporária por um canal seguro.'); return;
    }
    if (action === 'deactivate-user') {
      if (!confirm('Desativar esse acesso e encerrar as sessões abertas?')) return;
      await api('/api/users/' + id + '/deactivate', { method:'POST', body:{} });
      toast('Acesso desativado.'); await loadPage();
    }
  }
  global.SalaONLegacyActions = global.SalaONLegacyActions || {};
  global.SalaONLegacyActions.settings = { handles:(action) => supportedActions.has(action), handle };
})(window);
