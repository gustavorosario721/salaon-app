# SalaON

Sistema de gestão para salão de beleza. Esta versão inicia a migração gradual do frontend para React + Vite, preservando a identidade visual Liquid Glass e o backend Node.js existente.

## Stack

- Frontend: React + Vite + JavaScript/JSX (sem TypeScript).
- Backend: Node.js com servidor HTTP próprio.
- Banco: PostgreSQL no Supabase, obrigatório via `DATABASE_URL`.
- Hospedagem prevista: frontend estático buildado na Vercel e backend Node.js no Render. A configuração de proxy/CORS e domínio entre os dois serviços será fechada na etapa de integração de hospedagem.

## Preparar o banco

1. Crie um projeto PostgreSQL no Supabase.
2. Abra o SQL Editor do projeto.
3. Execute o conteúdo completo de `database/schema.sql` uma única vez em um banco vazio.
4. Configure `DATABASE_URL` no ambiente do backend. A aplicação não cria nem altera tabelas automaticamente.
5. Para dados de demonstração, siga `database/seeds/README.md`. A carga é executada manualmente no SQL Editor do Supabase; este projeto não possui o comando `npm run seed`. O seed cria somente o acesso da dona, além de registros fictícios de profissionais e clientes. Ele não cria logins para funcionárias ou clientes.

`database/schema.sql` é o schema consolidado final derivado da aplicação sequencial das seis migrations PostgreSQL existentes no ZIP original, acrescido da tabela `auth_identities` para associação futura de identidades OAuth2/OIDC. Não há histórico de migrations nem executor automático nesta versão.

Para bancos já criados, execute manualmente `database/migrations/2026-12-15-client-card-default.sql` uma vez para habilitar a escolha do cartão padrão e salvar os avatares no perfil. Bancos novos já recebem essas estruturas pelo schema consolidado.

## OAuth2/OIDC futuro

A autenticação própria por e-mail e senha continua sendo a autenticação ativa. A tabela `auth_identities` reserva o vínculo entre `users.id` e a identidade externa (`provider`, `issuer`, `provider_subject`), permitindo vários provedores por usuário e impedindo que o mesmo identificador externo seja vinculado a contas diferentes. O vínculo futuro deve exigir prova de posse da conta e validação do provedor; não associe contas automaticamente apenas porque o e-mail retornado coincide. `password_hash` passa a aceitar `NULL` para permitir, futuramente, contas criadas exclusivamente por provedor externo; o login por senha existente continua rejeitando contas sem hash válido.

Nenhum fluxo OAuth foi implementado: não há endpoints de autorização/callback, tokens externos, botão de login ou integração com Supabase Auth. Tokens de acesso/refresh do provedor não devem ser armazenados em texto puro nessa tabela.

## Desenvolvimento

Requer Node.js 22.5+ e acesso ao PostgreSQL.

```bash
npm install
cp .env.example .env
# preencha DATABASE_URL
npm run dev       # Vite em http://localhost:5173
npm start         # backend/API em http://localhost:3000
```

O Vite encaminha `/api` para `http://localhost:3000`. Para usar o frontend em desenvolvimento, mantenha o backend iniciado em outro terminal. O `vercel.json` configura o build estático para `frontend/dist`; o `render.yaml` configura somente o backend.

## Testes e build

```bash
npm test
npm run build
```

Os testes automatizados nesta etapa validam contratos de estrutura, schema e preservação das folhas de estilo. Os testes de integração que dependiam de SQLite local foram removidos; testes de integração reais com PostgreSQL devem ser reintroduzidos usando um banco de teste isolado.

## Modularização arquitetural

A auditoria e o plano incremental dos grandes módulos estão documentados em [docs/architecture-modularization.md](docs/architecture-modularization.md). Nesta etapa, o núcleo compartilhado do runtime legado foi separado em `public/legacy/core.js`, e dashboard, relatórios, notificações e copiloto foram extraídos para serviços independentes em `src/services/`. O restante do runtime autenticado e do dispatcher HTTP continua em migração; não considere a modularização concluída.

## Migração React em andamento

O ponto de entrada HTML é `frontend/index.html`, que monta a aplicação React por `frontend/src/main.jsx`. A autenticação de entrada (verificação de sessão, login e estados de carregamento/erro) já é controlada por React no módulo `frontend/src/modules/auth/AuthPage.jsx` e em `frontend/src/app/App.jsx`.

O `public/app.js` permanece temporariamente como adaptador do espaço autenticado. O React inicializa esse runtime somente depois de confirmar uma sessão válida e entrega a sessão por `window.SalaONLegacy`. A expiração e o encerramento da sessão retornam ao estado de autenticação React por eventos de aplicação. A tela de troca obrigatória de senha ainda é mantida no adaptador legado nesta fase.

A próxima etapa é migrar o shell autenticado e os módulos de negócio (dashboard, agenda, financeiro, clientes, equipe, serviços, relatórios, configurações e copiloto) para componentes React independentes. O legado só deve ser removido após equivalência funcional e validação de cada fluxo.

O cenário Liquid Glass, o host do modal e a região de notificações foram separados em componentes React (`components/visual`, `components/overlay` e `components/feedback`). As folhas `public/styles.css` e `public/glass.css`, os assets, os efeitos visuais e os nomes de classes existentes foram mantidos.

## Estrutura principal

```text
frontend/             aplicação React + Vite
  src/app/            composição da aplicação e roteamento
  src/legacy/         espaço para adaptadores transitórios
  index.html          documento de entrada Vite
database/schema.sql   schema PostgreSQL final consolidado
public/               CSS original, assets e ponte JS legada
src/                  backend Node.js e autenticação própria
scripts/              seed de dados iniciais
test/                 testes automatizados
```

## Segurança e operação

- Não coloque `DATABASE_URL`, chaves privadas ou segredos OAuth no frontend.
- A autorização continua sendo validada no backend, por perfil e salão.
- O backend exige PostgreSQL; SQLite e modo de demonstração sem senha foram removidos.
- O servidor não executa DDL ou migrations na inicialização. O Render publica apenas o backend; o build estático do React é destinado à Vercel.
- Nenhum deploy, alteração de infraestrutura ou operação em projeto Supabase foi realizado.
