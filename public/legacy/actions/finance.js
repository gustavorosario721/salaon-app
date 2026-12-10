/* Handlers do domínio finance; a lógica foi extraída sem alterar seus fluxos. */
(function registerFinanceActions(global) {
  'use strict';
  const supportedActions = new Set(["dashboard-finance","new-transaction","edit-transaction","settle-transaction","void-transaction","finance-filter","cash","pay-commission","new-category","new-payment-method"]);
  async function handle(action, context) {
    const {
      state, b, id, api, loadPage, renderShell, toast, openForm, openStatic,
      openPixPayment, openMercadoPagoCardForm, openTransaction,
      selectData, moneyInput, today, addDays, money, toISODate,
      shiftMonthClient, appointmentStatusLabel, modalContent
    } = context;
    if(action==='dashboard-finance'){
 state.financeFrom=b.dataset.from||'2000-01-01';state.financeTo=b.dataset.to||'2099-12-31';state.financeStatus=b.dataset.status||'all';state.financeQ='';state.page='finance';renderShell();return;}

    if(action==='new-transaction')await openTransaction(null);

    if(action==='edit-transaction'){const rows=await api('/api/transactions');await openTransaction(rows.find((x)=>x.id===id));}

    if(action==='settle-transaction'){const rows=await api('/api/transactions'),item=rows.find((x)=>x.id===id),methods=await api('/api/payment-methods');openForm('Registrar pagamento',[{name:'payment_method_id',label:'Forma de pagamento',type:'select',options:methods.filter((x)=>x.active).map((m)=>[String(m.id),m.name])},{name:'paid_date',label:'Data do pagamento',type:'date'}],{payment_method_id:item&&item.payment_method_id?String(item.payment_method_id):'',paid_date:today()},async(v)=>{await api('/api/transactions/'+id,{method:'PUT',body:Object.assign({},item,{amount:moneyInput(item.amount_cents),status:'paid',paid_date:v.paid_date,payment_method_id:v.payment_method_id})});toast('Pagamento registrado no sistema.');await loadPage();},'Este registro não confirma transação bancária.');}

    if(action==='void-transaction'){if(!confirm('Estornar este lançamento? Um lançamento pago gera um registro compensatório e mantém a trilha de auditoria.'))return;await api('/api/transactions/'+id,{method:'DELETE',body:{}});toast('Estorno registrado com auditoria.');await loadPage();}

    if(action==='finance-filter'){state.financeQ=document.getElementById('finance-search').value;state.financeFrom=toISODate(document.getElementById('finance-from').value);state.financeTo=toISODate(document.getElementById('finance-to').value);state.financeStatus=document.getElementById('finance-status').value;loadPage();}

    if(action==='cash'){const cash=await api('/api/cash');if(cash.open)openForm('Fechar caixa',[{name:'closing_counted_cents',label:'Valor contado em reais',type:'number',min:'0',step:'0.01'},{name:'notes',label:'Observações',type:'textarea',required:false}],{},async(v)=>{const result=await api('/api/cash/close',{method:'POST',body:{closing_counted_cents:v.closing_counted_cents,notes:v.notes}});toast('Caixa fechado. Esperado '+money(result.expected)+' · contado '+money(result.counted)+'.');await loadPage();},'O valor esperado é calculado usando entradas e saídas em dinheiro registradas desde a abertura.');else openForm('Abrir caixa',[{name:'opening_cents',label:'Valor inicial em reais',type:'number',min:'0',step:'0.01',required:false},{name:'notes',label:'Observações',type:'textarea',required:false}],{opening_cents:'0.00'},async(v)=>{await api('/api/cash/open',{method:'POST',body:{opening_cents:v.opening_cents||'0.00',notes:v.notes}});toast('Caixa aberto.');await loadPage();},'Abertura de caixa cria um registro de conciliação.');}

    if(action==='pay-commission'){if(!confirm('Registrar a comissão como paga? Isso criará uma despesa paga no financeiro.'))return;await api('/api/commissions/pay',{method:'POST',body:{id}});toast('Pagamento de comissão registrado.');await loadPage();}

    if(action==='new-category')openForm('Adicionar categoria',[{name:'name',label:'Nome da categoria',type:'text',maxlength:80},{name:'type',label:'Usar em',type:'select',options:[['income','Receitas'],['expense','Despesas'],['both','Receitas e despesas']]}],{},async(v)=>{await api('/api/categories',{method:'POST',body:v});toast('Categoria criada.');await loadPage();});

    if(action==='new-payment-method')openForm('Adicionar forma de pagamento',[{name:'name',label:'Nome exibido',type:'text',maxlength:60}],{},async(v)=>{await api('/api/payment-methods',{method:'POST',body:v});toast('Forma de pagamento criada.');await loadPage();},'Cadastre somente formas aceitas pelo salão.');
  }
  global.SalaONLegacyActions = global.SalaONLegacyActions || {};
  global.SalaONLegacyActions.finance = {
    handles: (action) => supportedActions.has(action),
    handle
  };
})(window);
