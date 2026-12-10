import React, { useEffect, useState } from 'react';
import { api, core, dateBR, money, PageState } from './pageUtils.js';

export function ClientsPage() {
  const [query,setQuery]=useState(core().state.clientQ||'');
  const [items,setItems]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const canEdit=['owner','reception'].includes(core().state.user?.role);
  async function load() { setLoading(true);setError('');try{setItems(await api('/api/clients?q='+encodeURIComponent(query)));}catch(err){setError(err.message||'Não foi possível carregar clientes.');}finally{setLoading(false);} }
  useEffect(()=>{load();},[]);
  if(loading||error)return <PageState loading={loading} error={error} onRetry={load}/>;
  return <section><div className="page-head"><div><p className="eyebrow">Relacionamento</p><h1>Clientes</h1><p>Acompanhe histórico, preferências de atendimento e consentimento de contato.</p></div><div className="head-actions">{canEdit&&<button className="button primary" data-action="new-client" type="button">+ Cliente</button>}</div></div>
    <section className="panel"><div className="toolbar"><input id="client-search" className="search-input" type="search" placeholder="Buscar nome, telefone ou e-mail" value={query} onChange={(event)=>setQuery(event.target.value)} onKeyDown={(event)=>{if(event.key==='Enter'){core().state.clientQ=query;load();}}}/></div>
      {items.length?<div className="table-wrap"><table className="data-table"><thead><tr><th>Cliente</th><th>Contato</th><th>Consentimento</th><th>Última visita</th><th>Serviço frequente</th><th>Ações</th></tr></thead><tbody>{items.map((item)=><tr key={item.id}><td><div className="cell-main">{item.name}</div>{item.notes&&<div className="cell-sub">{item.notes}</div>}</td><td>{item.phone||'—'}<div className="cell-sub">{item.email||''}</div></td><td><span className={'pill '+(item.consent_contact?'green':'gray')}>{item.consent_contact?'Registrado':'Não registrado'}</span></td><td>{item.last_visit?dateBR(item.last_visit):'Sem visita concluída'}{item.completed_visits>0&&<div className="cell-sub">{item.completed_visits} visita(s)</div>}</td><td>{item.frequent_service||'—'}</td><td><div className="row-actions"><button className="inline-button" data-action="client-history" data-id={item.id} type="button">Histórico</button>{canEdit&&item.active&&<><button className="inline-button" data-action="edit-client" data-id={item.id} type="button">Editar</button><button className="inline-button" data-action="deactivate-client" data-id={item.id} type="button">Desativar</button></>}</div></td></tr>)}</tbody></table></div>:<div className="empty-state">Ainda não há clientes para exibir.</div>}
      <p className="footnote">O serviço frequente vem dos atendimentos concluídos. Desativar um cadastro preserva o histórico associado.</p>
    </section>
  </section>;
}
