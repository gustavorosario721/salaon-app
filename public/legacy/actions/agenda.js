/* Handlers do domínio agenda; a lógica foi extraída sem alterar seus fluxos. */
(function registerAgendaActions(global) {
  'use strict';
  const supportedActions = new Set(["client-booking-open","client-booking-cancel","client-booking-category","client-booking-service","client-booking-professional","client-booking-time","client-booking-payment","client-pix-open","client-card-add","client-card-default","client-card-delete","client-booking-back","client-booking-submit","new-appointment","new-block","edit-appointment","agenda-mode","agenda-day","agenda-month-shift","appointment-status","receive-appointment"]);
  async function handle(action, context) {
    const {
      state, b, id, api, loadPage, toast, openForm, openStatic,
      openPixPayment, openMercadoPagoCardForm, openTransaction,
      selectData, moneyInput, today, addDays, money, toISODate,
      shiftMonthClient, appointmentStatusLabel, modalContent
    } = context;
    if(action==='client-booking-open'){state.clientBooking=state.clientBooking||{step:1,serviceId:null,professionalId:null,date:addDays(today(),2),time:null,paymentMethodId:'0'};await loadPage();document.getElementById('client-booking-panel')?.scrollIntoView({behavior:'smooth',block:'start'});return;}

    if(action==='client-booking-cancel'){state.clientBooking=null;await loadPage();return;}

    if(action==='client-booking-category'){if(state.clientBooking)state.clientBooking.category=b.dataset.category||'Todas';await loadPage();return;}

    if(action==='client-booking-service'){if(!state.clientBooking)state.clientBooking={step:1,serviceId:null,professionalId:null,date:addDays(today(),2),time:null,paymentMethodId:'0'};state.clientBooking.serviceId=id;state.clientBooking.professionalId=null;state.clientBooking.time=null;state.clientBooking.step=2;await loadPage();return;}

    if(action==='client-booking-professional'){state.clientBooking.professionalId=id;state.clientBooking.time=null;state.clientBooking.step=3;await loadPage();return;}

    if(action==='client-booking-time'){state.clientBooking.time=b.dataset.time;state.clientBooking.step=4;await loadPage();return;}

    if(action==='client-booking-payment'){state.clientBooking.paymentMethodId=String(id||0);await loadPage();return;}

    if(action==='client-pix-open'){const payment=await api('/api/client/appointments/'+id+'/pix',{method:'POST',body:{}});openPixPayment(payment,{id,total_cents:Number(b.dataset.totalCents||payment.amount_cents||0)});return;}

    if(action==='client-card-add'){const profile=await api('/api/client/payment-profile');openMercadoPagoCardForm(profile);return;}

    if(action==='client-card-default'){await api('/api/client/cards/'+id+'/default',{method:'POST',body:{}});toast('Cartão padrão atualizado.');await loadPage();return;}

    if(action==='client-card-delete'){if(!confirm('Remover este cartão salvo da sua carteira?'))return;await api('/api/client/cards/'+id,{method:'DELETE',body:{}});toast('Cartão removido.');await loadPage();return;}

    if(action==='client-booking-back'){state.clientBooking.step=Math.max(1,Number(state.clientBooking.step)-1);if(state.clientBooking.step<3)state.clientBooking.time=null;await loadPage();return;}

    if(action==='client-booking-submit'){const booking=state.clientBooking;if(!booking)throw new Error('Inicie um agendamento para continuar.');b.disabled=true;b.textContent='Confirmando…';try{const created=await api('/api/client/appointments',{method:'POST',body:{date:booking.date,time:booking.time,service_id:booking.serviceId,professional_id:booking.professionalId,payment_method_id:booking.paymentMethodId}});state.clientBooking=null;if(booking.paymentMethodId&&String(booking.paymentMethodId)!=='0'){const methods=await api('/api/client/booking-options');const selected=methods.payment_methods.find(x=>String(x.id)===String(booking.paymentMethodId));if(selected&&/pix/i.test(selected.name)){const pix=await api('/api/client/appointments/'+created.id+'/pix',{method:'POST',body:{}});toast('Agendamento solicitado. QR Code Pix gerado.');await loadPage();openPixPayment(pix,created);return;}}toast('Agendamento solicitado! A equipe do salão poderá confirmar o horário.');await loadPage();}finally{if(b.isConnected)b.disabled=false;}return;}

    if(action==='new-appointment'||action==='new-block'||action==='edit-appointment'){const [clients,pros,services]=await Promise.all([api('/api/clients'),api('/api/professionals'),api('/api/services')]);let item=null,items=[];if(action==='edit-appointment'){items=await api('/api/appointments');item=items.find((x)=>x.id===id);const detail=await api('/api/appointments/'+id+'/items');item.service_ids=detail.map((x)=>String(x.service_id));}const isBlock=action==='new-block'||(item&&item.status==='blocked'),tomorrow=addDays(today(),1);const fields=[{name:'starts_at',label:'Dia e horário',type:'datetime-local'},{name:'professional_id',label:'Profissional',type:'select',options:pros.filter((x)=>x.active).map((x)=>[String(x.id),x.name])},{name:'client_id',label:'Cliente',type:'select',required:!isBlock,placeholder:'Selecione uma cliente',options:clients.filter((x)=>x.active).map((x)=>[String(x.id),x.name])},{name:'service_ids',label:'Serviços',type:'multi',required:!isBlock,wide:true,options:services.filter((x)=>x.active).map((x)=>[String(x.id),x.name+' · '+money(x.price_cents)])},{name:'status',label:'Status inicial',type:'select',options:[['scheduled','Agendado'],['confirmed','Confirmado'],['blocked','Bloqueio de horário']]},{name:'duration_minutes',label:'Duração do bloqueio (minutos)',type:'number',min:5,max:1440,required:false},{name:'notes',label:'Observações',type:'textarea',required:false,wide:true}];const values=item?{starts_at:item.starts_at.slice(0,16),professional_id:String(item.professional_id||''),client_id:String(item.client_id||''),service_ids:item.service_ids,status:item.status==='blocked'?'blocked':item.status,duration_minutes:item.duration_minutes,notes:item.notes||''}:{starts_at:tomorrow+'T10:00',professional_id:pros.find((x)=>x.active)?String(pros.find((x)=>x.active).id):'',client_id:'',service_ids:[],status:isBlock?'blocked':'scheduled',duration_minutes:60};openForm(item?'Editar horário':isBlock?'Bloquear horário':'Novo atendimento',fields,values,async(v)=>{await api('/api/appointments'+(item?'/'+item.id:''),{method:item?'PUT':'POST',body:v});toast(item?'Horário atualizado.':'Horário criado.');await loadPage();},'Conflitos da profissional são recusados pelo servidor. Preços e duração ficam registrados no atendimento.');}

    if(action==='agenda-mode'){state.agendaMode=b.dataset.value;loadPage();return;}

    if(action==='agenda-day'){state.agendaDate=b.dataset.value;state.agendaMode='day';loadPage();return;}

    if(action==='agenda-month-shift'){state.agendaDate=shiftMonthClient(state.agendaDate||today(),Number(b.dataset.offset)||0);loadPage();return;}

    if(action==='appointment-status'){const next=b.dataset.status;if(!confirm('Atualizar o status do atendimento para '+appointmentStatusLabel(next).toLowerCase()+'?'))return;await api('/api/appointments/'+id+'/status',{method:'POST',body:{status:next}});toast('Status do atendimento atualizado.');await loadPage();}

    if(action==='receive-appointment'){const methods=await api('/api/payment-methods');openForm('Registrar recebimento',[{name:'payment_method_id',label:'Forma informada',type:'select',options:methods.filter((x)=>x.active).map((x)=>[String(x.id),x.name])}],{},async(v)=>{await api('/api/appointments/'+id+'/receive',{method:'POST',body:v});toast('Recebimento lançado como pago/manual.');await loadPage();},'Sem integração de pagamento. O registro documenta uma confirmação manual.');}
  }
  global.SalaONLegacyActions = global.SalaONLegacyActions || {};
  global.SalaONLegacyActions.agenda = {
    handles: (action) => supportedActions.has(action),
    handle
  };
})(window);
