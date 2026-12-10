# Auditoria e plano de modularização do SalaON

## Objetivo

Reduzir acoplamento e concentração de responsabilidades sem alterar regras de negócio, contratos HTTP, permissões, dados ou identidade visual Liquid Glass v2. A migração é incremental: cada domínio deve ter fronteira explícita, dependências injetadas e validação antes de remover o legado.

## Diagnóstico inicial

| Área | Evidência | Risco |
|---|---|---|
| Runtime autenticado do frontend | `public/app.js`: aproximadamente 138 KB antes da extração inicial, 62 funções nomeadas e estado global compartilhado. | Mudanças em uma tela podem afetar navegação, formulários, modais e outras telas. |
| Dispatcher/backend | `src/server.js`: aproximadamente 110 KB antes das extrações, com validação, regras, SQL, integração Mercado Pago, autenticação, relatórios e despacho de rotas. | Alto acoplamento entre HTTP, domínio e persistência; revisão e testes por responsabilidade ficam difíceis. |
| CSS de produto | `public/styles.css`: aproximadamente 169 KB; `public/glass.css`: aproximadamente 85 KB. | Sobrescritas acumuladas, seletores globais e ordem de cascata tornam mudanças visuais arriscadas. |
| Ações do frontend | `bindPageActions()` concentra muitos fluxos de agenda, financeiro, clientes, equipe, serviços, reservas, pagamentos e configurações. | Um único handler central mistura navegação, regra de interface, validação, API e feedback. |
| Fronteira React/legado | React já controla autenticação e composição inicial, mas `LegacyWorkspace` ainda inicia o runtime autenticado inteiro. | A aplicação autenticada ainda não é composta por módulos React independentes. |
| Testes | Os testes existentes cobrem estrutura, schema e algumas invariantes; ainda faltam testes comportamentais por domínio e integração PostgreSQL isolada. | Regressões de fluxo podem escapar de testes estruturais. |

## Implementado nesta etapa

### Frontend

- Extraído o núcleo compartilhado do runtime para `public/legacy/core.js`.
- O núcleo encapsula estado compartilhado, formatação, datas, tema, identidade de marca e cliente HTTP.
- `public/app.js` consome o objeto `window.SalaONLegacyCore`, em vez de declarar novamente esse conjunto de utilitários.
- `App.jsx` carrega o núcleo antes do adaptador legado, preservando a ordem de inicialização.
- O runtime autenticado continua legado nesta etapa; nenhuma tela de negócio foi removida ou reescrita.

### Backend

- Extraído `dashboard` e `financialSummary` para `src/services/dashboard.js`.
- Extraído `report` para `src/services/reports.js`.
- Extraído `notifications` para `src/services/notifications.js`.
- Extraídos análise local, sanitização de pergunta, integração opcional com provedor de IA e histórico do copiloto para `src/services/copilot.js`.
- Os serviços recebem dependências explícitas por factories, evitando importar o dispatcher HTTP e reduzindo dependências implícitas.
- As rotas e contratos HTTP continuam no servidor atual; autorização e acesso ao banco permanecem no backend.

## Próximas etapas recomendadas

1. **Frontend — shell e navegação React:** mover cabeçalho, navegação por perfil, menu móvel, tema e ações globais para componentes React. Manter o conteúdo de cada tela legado atrás de adaptadores temporários.
2. **Frontend — separar o handler de ações:** dividir `bindPageActions()` por domínio (agenda/reservas, financeiro, clientes, equipe/serviços, configurações e copiloto), usando um contexto explícito de serviços e estado.
3. **Frontend — migrar telas em ordem de dependência:** dashboard, clientes/serviços, equipe, agenda/reservas, financeiro/relatórios, configurações e copiloto. Cada tela deve controlar seu próprio estado React e consumir serviços de API, sem manipulação imperativa do DOM.
4. **Backend — dividir o dispatcher:** mover grupos de endpoints para controladores por domínio e regras para serviços. O dispatcher deve ficar responsável apenas por middleware, autenticação da requisição, roteamento e tratamento uniforme de erros.
5. **Backend — separar persistência:** introduzir repositórios por domínio somente quando isso reduzir SQL duplicado ou acoplamento; não criar abstrações genéricas sem benefício claro.
6. **CSS — modularização por domínio e camadas:** inventariar seletores e dependências, estabelecer tokens/base/componentes/domínios e mover regras preservando a ordem efetiva da cascata. Não usar `@layer` nem reordenar blocos sem testes visuais porque isso pode alterar precedência existente.
7. **Validação:** testes unitários de regras, testes HTTP com PostgreSQL de teste isolado, testes de autorização por perfil, smoke tests e comparação visual responsiva/tema claro/escuro.

## Regras de segurança da refatoração

- PostgreSQL no Supabase é o único banco; não reintroduzir SQLite.
- Preservar autenticação própria por e-mail/senha e as permissões por papel e salão.
- Não alterar contratos de API sem necessidade comprovada.
- Não mover segredos ou regras de autorização para o frontend.
- Não alterar schema, dados, credenciais, variáveis de ambiente, infraestrutura ou deploy de produção nesta etapa.
- Não apagar o legado até que cada fluxo tenha equivalência funcional e validação.
- Não fazer merge em `main` antes de build, testes e revisão da PR.

## Limitações de validação desta etapa

As alterações foram gravadas na branch de trabalho. O ambiente desta execução não executou `npm test` nem `npm run build`; portanto, não há afirmação de que os testes ou build passaram. O status de deploy da Vercel deve ser verificado separadamente e não substitui testes funcionais.


## Etapa seguinte — navegação principal em React

- Extraído o agrupamento de páginas e a renderização dos links para `frontend/src/modules/navigation/PrimaryNavigation.jsx`.
- O componente recebe a lista de páginas já filtrada por papel, preservando as permissões existentes e o estado visual da página ativa.
- O runtime legado mantém temporariamente o shell e os controles globais, mas entrega ao React a região da navegação por um evento de integração explícito.
- A navegação continua delegando a mudança de página ao runtime atual; isso evita reescrever nesta etapa os fluxos de carregamento dos módulos de negócio.
- O adaptador de integração desmonta a raiz React anterior antes de montar a nova região, acompanhando a recriação do shell legado.
- O cabeçalho completo e os controles globais agora são renderizados por React; o adaptador legado fornece apenas dados e callbacks para navegação, tema, notificações, perfil e encerramento de sessão.


## Etapa seguinte — cabeçalho e controles globais em React

- Migrado o cabeçalho completo para `frontend/src/modules/shell/AppHeader.jsx`, incluindo marca, navegação principal, menu móvel, notificações, seleção de tema, perfil e saída.
- O componente React usa os mesmos nomes de classes, regiões e pontos de integração visuais, preservando a identidade Liquid Glass v2 e as regras CSS responsivas existentes.
- A navegação continua recebendo do backend de interface a lista de páginas já autorizadas por papel; o React não calcula nem amplia permissões.
- O adaptador `LegacyWorkspace` agora monta uma única raiz React no cabeçalho e delega operações de negócio ao bridge legado.
- O runtime legado continua responsável pelos fluxos existentes de perfil, notificações, tema, sessão e carregamento das páginas. Nenhuma rota de API, autenticação, regra de negócio ou persistência foi alterada.
- A separação dos handlers de agenda/reservas e financeiro foi concluída na Etapa 3, mantendo os contratos e o runtime legado como adaptador temporário.


## Etapa 3 — handlers de agenda/reservas e financeiro

- Extraídos os handlers de agenda e reservas para `public/legacy/actions/agenda.js`.
- Extraídos os handlers financeiros para `public/legacy/actions/finance.js`, incluindo lançamentos, baixa/estorno, caixa, categorias/formas de pagamento, comissões e filtros de visão financeira.
- Os módulos registram apenas os domínios que atendem e recebem um contexto explícito do adaptador legado. O dispatcher principal delega a ação ao módulo correspondente e mantém os demais handlers no runtime original.
- Os scripts de domínio são carregados depois do núcleo compartilhado e antes de `public/app.js`, preservando a ordem de inicialização.
- A implementação dos fluxos, endpoints, payloads, mensagens, validações, permissões e regras de negócio foi preservada; não houve alteração de backend, banco ou CSS.
- O handler de ações restante continua responsável pelos demais domínios, que serão extraídos em etapas posteriores.

### Validação da etapa 3

- Adicionados testes estruturais para a ordem de carregamento, registro dos módulos e delegação de ações.
- O build de preview da Vercel será usado para validar a compilação do frontend. Testes Node e validação funcional de ponta a ponta ainda precisam ser executados em ambiente apropriado; o build isoladamente não comprova os fluxos de agenda e financeiro.


## Etapa 4 — handlers de clientes, equipe, serviços, configurações e Copilot

- Extraídos os handlers de clientes para `public/legacy/actions/clients.js`, incluindo cadastro, edição, desativação e histórico.
- Extraídos os handlers de equipe para `public/legacy/actions/team.js`, incluindo cadastro, edição e desativação de profissionais.
- Extraídos os handlers de catálogo para `public/legacy/actions/services.js`, incluindo cadastro, edição e arquivamento de serviços.
- Extraídos os handlers de configurações e acessos para `public/legacy/actions/settings.js`, preservando horários, identidade da marca, canais, criação de usuários, redefinição de senha e desativação de acesso.
- Extraída a ação de sugestões do Copilot para `public/legacy/actions/copilot.js`.
- Os módulos são carregados depois do núcleo, agenda e financeiro, e antes do dispatcher principal. Cada módulo registra as ações que atende e recebe dependências pelo contexto explícito.
- O dispatcher principal mantém somente ações globais e de relatórios que ainda não foram extraídas; os handlers dos domínios desta etapa foram removidos dele.
- Não foram alterados endpoints, payloads, regras de negócio, autorização do backend, banco PostgreSQL, autenticação, CSS ou componentes visuais.

### Validação da etapa 4

- Adicionados testes estruturais para ordem de carregamento, registro dos módulos, ações extraídas e delegação do dispatcher.
- Build e testes completos ainda precisam ser executados em ambiente com dependências instaladas; testes estruturais não substituem validação funcional de ponta a ponta.


## Etapa 5 — primeiras telas de negócio em React

- Criados módulos React independentes para dashboard da dona, clientes, serviços e equipe em `frontend/src/modules/pages/`.
- As telas usam estado React, carregamento assíncrono e consumo direto da API existente pelo cliente autenticado compartilhado. Não foi criada uma nova camada de autenticação nem foram alterados endpoints ou payloads.
- O dashboard da dona mantém os indicadores financeiros e operacionais, vencimentos, agenda dos próximos dias, filtros por mês e atalhos para os fluxos existentes.
- Clientes mantém busca, histórico, consentimento, visitas e ações de cadastro/edição/desativação. Serviços mantém preços, duração, categorias, comissões e ações de gestão. Equipe mantém profissionais e demonstrativos de comissão.
- As telas são selecionadas conforme o papel atual: dashboard para dona; clientes/equipe/serviços para dona e recepção; serviços para profissional. A lista de navegação e a autorização real continuam sendo controladas pelo runtime/backend existentes.
- Os botões React preservam os identificadores de ação e delegam temporariamente os formulários e operações ao dispatcher legado. O runtime antigo continua atendendo às demais telas e ao portal da cliente.
- A integração desmonta a raiz React quando a navegação retorna a uma tela legada ou quando o shell é recriado. Atualizações de dados remontam a tela para recarregar o estado do servidor.
- Nenhuma regra de negócio, contrato HTTP, autenticação, permissão do backend, banco PostgreSQL, configuração de infraestrutura ou identidade CSS Liquid Glass foi alterada.

### Validação da etapa 5

- Adicionados testes estruturais para os quatro módulos React, carregamento por papel, integração com a ponte legada e preservação das ações existentes.
- A compilação de produção/preview da Vercel valida a transformação JSX/Vite. A execução de `npm test` e a validação funcional com perfis reais ainda são necessárias antes de considerar a migração integral concluída.
- O dashboard da recepção/profissional e o portal da cliente permanecem no runtime legado nesta etapa, assim como agenda, financeiro, relatórios, Copilot e configurações.
