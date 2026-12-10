import React, { useEffect, useState } from 'react';
import { api, core, money, PageState } from './pageUtils.js';

export function ServicesPage() {
  const [items,setItems]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const canEdit=core().state.user?.role==='owner';
  async function load(){setLoading(true);setError('');try{setItems(await api('/api/services'));}catch(err){setError(err.message||'Não foi possível carregar serviços.');}finally{setLoading(false);}}
  useEffect(()=>{load();},[]);
  if(loading||error)return <PageState loading={loading} error={error} onRetry={load}/>;
  return <section><div className="page-head"><div><p className="eyebrow">Catálogo do salão</p><h1>Serviços e preços</h1><p>Novos atendimentos guardam uma cópia do preço, duração e comissão vigentes.</p></div><div className="head-actions">{canEdit&&<button className="button primary" data-action="new-service" type="button">+ Serviço</button>}</div></div>
    <section className="panel"><div className="grid stats-grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))'}}>{items.filter((item)=>item.active).map((item)=><article className="stat-card purple" key={item.id}><div className="stat-label">{item.category}</div><div className="stat-value">{money(item.price_cents)}</div><div className="stat-foot">{item.name} · {item.duration_minutes} min{canEdit?' · '+item.commission_bps/100+'% comissão':''}</div></article>)}</div>
      <div className="table-wrap section-gap"><table className="data-table"><thead><tr><th>Serviço</th><th>Categoria</th><th>Duração</th><th>Preço atual</th>{canEdit&&<th>Comissão</th>}<th>Status</th><th/></tr></thead><tbody>{items.map((item)=><tr key={item.id}><td className="cell-main">{item.name}</td><td>{item.category}</td><td>{item.duration_minutes} min</td><td>{money(item.price_cents)}</td>{canEdit&&<td>{item.commission_bps/100}%</td>}<td><span className={'pill '+(item.active?'green':'gray')}>{item.active?'Ativo':'Inativo'}</span></td><td>{canEdit&&item.active&&<div className="row-actions"><button className="inline-button" data-action="edit-service" data-id={item.id} type="button">Editar</button><button className="inline-button" data-action="deactivate-service" data-id={item.id} type="button">Arquivar</button></div>}</td></tr>)}</tbody></table></div>
    </section>
  </section>;
}
