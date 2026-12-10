export const core = () => window.SalaONLegacyCore;
export const api = (...args) => core().api(...args);
export const money = (value) => core().money(value);
export const dateBR = (value) => core().dateBR(value);
export const esc = (value) => core().esc(value);
export function monthLabel(month) {
  if (!month) return '';
  return new Intl.DateTimeFormat('pt-BR', { month:'long', year:'numeric', timeZone:'America/Bahia' })
    .format(new Date(month + '-15T12:00:00-03:00'));
}
export function todayLabel() {
  return new Intl.DateTimeFormat('pt-BR', { timeZone:'America/Bahia', weekday:'long', day:'numeric', month:'long', year:'numeric' }).format(new Date());
}
export function greeting() {
  const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone:'America/Bahia', hour:'2-digit', hourCycle:'h23' }).format(new Date()));
  return hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
}
export function PageState({ loading, error, onRetry }) {
  if (loading) return <div className="grid stats-grid" aria-live="polite">{[1,2,3,4].map((item) => <div className="skeleton" key={item} />)}</div>;
  if (error) return <section className="panel"><h2>Não foi possível carregar</h2><p className="error-text">{error}</p><button className="button secondary" type="button" onClick={onRetry}>Tentar novamente</button></section>;
  return null;
}
