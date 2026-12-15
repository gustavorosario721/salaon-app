'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

test('Bricolage Grotesque é a tipografia principal do produto', async () => {
  const root = path.resolve(__dirname, '..');
  const css = await fs.readFile(path.join(root, 'public/styles.css'), 'utf8');
  const glass = await fs.readFile(path.join(root, 'public/glass.css'), 'utf8');
  const html = await fs.readFile(path.join(root, 'frontend/index.html'), 'utf8');
  assert.match(html, /fonts\.googleapis\.com\/css2\?family=Bricolage\+Grotesque/);
  assert.match(html, /src=\"\/src\/main\.jsx\"/);
  const app = await fs.readFile(path.join(root, 'public/app.js'), 'utf8');
  assert.match(app, /brand-name brand-wordmark-text/);
  assert.doesNotMatch(app, /brand-wordmark-frame mobile-wordmark/);
  assert.match(css, /--font-ui:\s*"Bricolage Grotesque"/);
  assert.match(css, /--font-editorial:\s*"Bricolage Grotesque"/);
  assert.match(glass, /--font-display:var\(--font-editorial\)/);
  assert.match(glass, /booking-category-tabs/);
  assert.match(glass, /booking-service-search/);
  assert.match(glass, /@media\(max-width:480px\)/);
  assert.match(glass, /booking-payment-grid/);
  assert.match(glass, /brand-color-grid/);
  assert.match(glass, /booking-toggle-track/);
  assert.match(glass, /client-social-button/);
  assert.match(glass, /client-wallet-panel/);
  assert.match(app, /form-checkout__expirationDate/);
  assert.match(app, /openPixPayment/);
  assert.match(app, /client-card-add/);
  assert.match(app, /wallet-add-card-disabled/);
  assert.match(app, /name=\"instagram_url\" type=\"text\" inputmode=\"url\"/);
  assert.match(glass, /brand-lockup \.brand-name span.*#37b879/s);
  assert.doesNotMatch(css + glass, /--font-ui:\s*"DM Sans"|--font-editorial:\s*"Lora"/);
});


test('o frontend tem entrada React e mantém o CSS Liquid Glass original', async () => {
  const root = path.resolve(__dirname, '..');
  const app = await fs.readFile(path.join(root, 'frontend/src/app/App.jsx'), 'utf8');
  const main = await fs.readFile(path.join(root, 'frontend/src/main.jsx'), 'utf8');
  const scene = await fs.readFile(path.join(root, 'frontend/src/components/visual/GlassScene.jsx'), 'utf8');
  const css = await fs.readFile(path.join(root, 'public/styles.css'), 'utf8');
  const glass = await fs.readFile(path.join(root, 'public/glass.css'), 'utf8');
  assert.match(main, /createRoot/);
  assert.doesNotMatch(main, /StrictMode/);
  assert.match(app, /AuthPage/);
  assert.match(app, /LegacyWorkspace/);
  assert.match(app, /id=\"app\"/);
  assert.match(scene, /glass-scene/);
  assert.ok(css.length > 100000);
  assert.ok(glass.length > 50000);
});

test('schema PostgreSQL contém o estado final e vínculo OAuth futuro sem Supabase Auth', async () => {
  const root = path.resolve(__dirname, '..');
  const schema = await fs.readFile(path.join(root, 'database/schema.sql'), 'utf8');
  for (const table of ['salons','users','sessions','professionals','clients','services','appointments','financial_transactions','commissions','professional_services','ai_conversations','client_payment_profiles','client_saved_cards','appointment_payments','auth_identities']) {
    assert.match(schema, new RegExp('CREATE TABLE ' + table + ' \\('));
  }
  assert.match(schema, /UNIQUE\(provider, issuer, provider_subject\)/);
  assert.doesNotMatch(schema, /schema_migrations|auth\.users|auth\.identities/i);
  assert.match(schema, /password_hash TEXT,/);
});

test('SQLite e migrations incrementais foram removidos do projeto', async () => {
  const root = path.resolve(__dirname, '..');
  const files = await fs.readdir(root);
  assert.ok(!files.includes('migrations'));
  assert.ok(!files.includes('package-lock.json'));
  const db = await fs.readFile(path.join(root, 'src/db.js'), 'utf8');
  const pkg = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  assert.doesNotMatch(db, /node:sqlite|SALAON_DB_PATH|BEGIN IMMEDIATE/);
  assert.match(db, /DATABASE_URL é obrigatório/);
  assert.ok(!pkg.dependencies?.sqlite3);
  assert.ok(!pkg.scripts['migrate:sqlite-to-postgres']);
});

test('a autenticação inicial é renderizada por React e o legado só inicia após sessão válida', async () => {
  const root = path.resolve(__dirname, '..');
  const app = await fs.readFile(path.join(root, 'frontend/src/app/App.jsx'), 'utf8');
  const auth = await fs.readFile(path.join(root, 'frontend/src/modules/auth/AuthPage.jsx'), 'utf8');
  const legacy = await fs.readFile(path.join(root, 'public/app.js'), 'utf8');
  assert.match(auth, /fetch\('\/api\/auth\/login'/);
  assert.match(app, /fetch\('\/api\/auth\/me'/);
  assert.match(app, /<AuthPage onAuthenticated=\{setSession\}/);
  assert.match(legacy, /window\.SalaONLegacy=\{start\(session\)/);
  assert.match(app, /salaon:session-expired/);
  assert.match(app, /salaon:logout/);
  assert.doesNotMatch(legacy, /\(async\(\)=>\{try\{const session=await api\('\/api\/auth\/me'/);
});


test('o runtime legado separa o núcleo compartilhado da composição da aplicação', async () => {
  const root = path.resolve(__dirname, '..');
  const core = await fs.readFile(path.join(root, 'public/legacy/core.js'), 'utf8');
  const legacy = await fs.readFile(path.join(root, 'public/app.js'), 'utf8');
  const app = await fs.readFile(path.join(root, 'frontend/src/app/App.jsx'), 'utf8');
  assert.match(core, /window\.SalaONLegacyCore/);
  assert.match(core, /const api=async/);
  assert.doesNotMatch(legacy, /const state=/);
  assert.match(legacy, /window\.SalaONLegacyCore/);
  assert.ok(app.indexOf("loadScript('/legacy/core.js'") < app.indexOf("loadScript('/app.js'"));
});

test('dados demonstrativos são provisionados por SQL isolado, não por seed JavaScript ou frontend', async () => {
  const root = path.resolve(__dirname, '..');
  const sql = await fs.readFile(path.join(root, 'database/seeds/demo.sql'), 'utf8');
  const app = await fs.readFile(path.join(root, 'public/app.js'), 'utf8');
  const pkg = JSON.parse(await fs.readFile(path.join(root, 'package.json'), 'utf8'));
  assert.match(sql, /BEGIN;/);
  assert.match(sql, /SalaON Estúdio de Beleza \(Demonstração\)/);
  assert.match(sql, /dona@salaon\.local/);
  assert.match(sql, /must_change_password/);
  const passwordHelper = await fs.readFile(path.join(root, 'scripts/generate-demo-password-hash.js'), 'utf8');
  assert.match(passwordHelper, /password.length < 6/);
  assert.match(sql, /pbkdf2\\\$260000/);
  assert.match(sql, /LOWER\(email\)/);
  assert.doesNotMatch(sql, /DELETE FROM public\./i);
  assert.ok(!pkg.scripts.seed);
  assert.doesNotMatch(app, /Marina Oliveira|Lívia Costa|Rafaela Almeida|Camila Nascimento|Joana Santos|dona@salaon\.local/);
  await assert.rejects(fs.access(path.join(root, 'scripts/seed.js')));
});

test('serviços de domínio do backend são injetados no dispatcher HTTP', async () => {
  const root = path.resolve(__dirname, '..');
  const server = await fs.readFile(path.join(root, 'src/server.js'), 'utf8');
  const dashboard = await fs.readFile(path.join(root, 'src/services/dashboard.js'), 'utf8');
  const reports = await fs.readFile(path.join(root, 'src/services/reports.js'), 'utf8');
  const notifications = await fs.readFile(path.join(root, 'src/services/notifications.js'), 'utf8');
  const copilot = await fs.readFile(path.join(root, 'src/services/copilot.js'), 'utf8');
  assert.match(server, /createDashboardService/);
  assert.match(server, /createReportsService/);
  assert.match(server, /createNotificationsService/);
  assert.match(server, /createCopilotService/);
  assert.match(dashboard, /return \{ financialSummary, dashboard \}/);
  assert.match(reports, /return \{ report \}/);
  assert.match(notifications, /return \{ notifications \}/);
  assert.match(copilot, /return \{ copilot, copilotHistory \}/);
  assert.doesNotMatch(server, /async function (financialSummary|dashboard|report|notifications|insights|copilotHistory)\s*\(/);
});


test('senhas aceitam mínimo de seis caracteres e o botão Mostrar recebe o elemento clicado', async () => {
  const root = path.resolve(__dirname, '..');
  const app = await fs.readFile(path.join(root, 'public/app.js'), 'utf8');
  const server = await fs.readFile(path.join(root, 'src/server.js'), 'utf8');
  assert.match(app, /function togglePassword\(button\)\{button=button\.currentTarget\|\|button;/);
  assert.match(app, /Use pelo menos 6 caracteres/);
  assert.match(app, /minlength="6"/);
  assert.match(app, /minlength:6/);
  assert.doesNotMatch(app, /12 caracteres|minlength:?12/);
  assert.match(server, /next\.length < 6/);
  assert.match(server, /password\.length < 6/g);
  assert.doesNotMatch(server, /length < 12|12 caracteres/);
});


test('dashboard recebe localDate por injeção de dependência', async () => {
  const root = path.resolve(__dirname, '..');
  const dashboard = await fs.readFile(path.join(root, 'src/services/dashboard.js'), 'utf8');
  const server = await fs.readFile(path.join(root, 'src/server.js'), 'utf8');
  assert.ok(dashboard.includes('function createDashboardService({ db, monthBounds, priorMonth, localDate })'));
  assert.ok(server.includes('createDashboardService({ db, monthBounds, priorMonth, localDate })'));
});


test('a navegação principal é renderizada por um módulo React e respeita páginas permitidas', async () => {
  const root = path.resolve(__dirname, '..');
  const navigation = await fs.readFile(path.join(root, 'frontend/src/modules/navigation/PrimaryNavigation.jsx'), 'utf8');
  const workspace = await fs.readFile(path.join(root, 'frontend/src/app/LegacyWorkspace.jsx'), 'utf8');
  const legacy = await fs.readFile(path.join(root, 'public/app.js'), 'utf8');
  assert.match(navigation, /pages\.filter/);
  assert.match(navigation, /currentPage === id/);
  assert.match(navigation, /onClick=\{\(\) => onNavigate\(id\)\}/);
  assert.match(workspace, /createRoot\(target\)/);
  assert.match(workspace, /salaon:workspace-rendered/);
  assert.match(workspace, /getHeaderSnapshot/);
  const header = await fs.readFile(path.join(root, 'frontend/src/modules/shell/AppHeader.jsx'), 'utf8');
  assert.match(header, /id="main-nav"/);
  assert.match(legacy, /<div id="main-header"><\/div>/);
  assert.doesNotMatch(legacy, /function navigationMarkup\(/);
  assert.match(legacy, /navigate\(page\)/);
});


test('o cabeçalho e os controles globais são compostos por React sem alterar o bridge legado', async () => {
  const root = path.resolve(__dirname, '..');
  const header = await fs.readFile(path.join(root, 'frontend/src/modules/shell/AppHeader.jsx'), 'utf8');
  const workspace = await fs.readFile(path.join(root, 'frontend/src/app/LegacyWorkspace.jsx'), 'utf8');
  const legacy = await fs.readFile(path.join(root, 'public/app.js'), 'utf8');
  assert.match(header, /PrimaryNavigation/);
  assert.match(header, /onThemeChange/);
  assert.match(header, /onNotifications/);
  assert.match(header, /onProfile/);
  assert.match(header, /onLogout/);
  assert.match(header, /aria-expanded=\{menuOpen\}/);
  assert.match(workspace, /<AppHeader/);
  assert.match(workspace, /getHeaderSnapshot/);
  assert.match(legacy, /<div id="main-header"><\/div>/);
  assert.match(legacy, /setTheme\(preference\)/);
  assert.match(legacy, /showNotifications,showProfile:profileDetails,logout/);
  assert.doesNotMatch(legacy, /<header class="topbar glass-card">/);
});


test('handlers de agenda/reservas e financeiro são carregados antes do dispatcher legado', async () => {
  const root = path.resolve(__dirname, '..');
  const app = await fs.readFile(path.join(root, 'frontend/src/app/App.jsx'), 'utf8');
  const legacy = await fs.readFile(path.join(root, 'public/app.js'), 'utf8');
  const agenda = await fs.readFile(path.join(root, 'public/legacy/actions/agenda.js'), 'utf8');
  const finance = await fs.readFile(path.join(root, 'public/legacy/actions/finance.js'), 'utf8');
  assert.ok(app.indexOf("loadScript('/legacy/core.js'") < app.indexOf("loadScript('/legacy/actions/agenda.js'"));
  assert.ok(app.indexOf("loadScript('/legacy/actions/agenda.js'") < app.indexOf("loadScript('/legacy/actions/finance.js'"));
  assert.ok(app.indexOf("loadScript('/legacy/actions/finance.js'") < app.indexOf("loadScript('/app.js'"));
  for (const action of ['client-booking-submit', 'new-appointment', 'new-block', 'edit-appointment', 'agenda-mode', 'appointment-status']) {
    assert.match(agenda, new RegExp(action));
  }
  for (const action of ['new-transaction', 'settle-transaction', 'void-transaction', 'cash', 'pay-commission', 'new-category', 'new-payment-method']) {
    assert.match(finance, new RegExp(action));
  }
  assert.match(legacy, /actionHandlers\?\.agenda\?\.handles\(action\)/);
  assert.match(legacy, /actionHandlers\?\.finance\?\.handles\(action\)/);
  assert.doesNotMatch(legacy, /if\(action==='new-transaction'\)/);
  assert.doesNotMatch(legacy, /if\(action==='client-booking-submit'\)/);
});


test('handlers de clientes, equipe, serviços, configurações e Copilot são módulos de domínio', async () => {
  const root = path.resolve(__dirname, '..');
  const app = await fs.readFile(path.join(root, 'frontend/src/app/App.jsx'), 'utf8');
  const legacy = await fs.readFile(path.join(root, 'public/app.js'), 'utf8');
  const domains = {
    clients: ['new-client','edit-client','deactivate-client','client-history'],
    team: ['new-professional','edit-professional','deactivate-professional'],
    services: ['new-service','edit-service','deactivate-service'],
    settings: ['save-settings','new-user','reset-user-password','deactivate-user'],
    copilot: ['ask-suggestion']
  };
  const orderedScripts = ['agenda','finance','clients','team','services','settings','copilot'];
  let previous = app.indexOf("loadScript('/legacy/core.js'");
  for (const domain of orderedScripts) {
    const next = app.indexOf("loadScript('/legacy/actions/" + domain + ".js'");
    assert.ok(next > previous, domain + ' deve carregar na ordem correta');
    previous = next;
    const source = await fs.readFile(path.join(root, 'public/legacy/actions/' + domain + '.js'), 'utf8');
    assert.match(source, new RegExp('SalaONLegacyActions\\.' + domain));
    for (const action of domains[domain] || []) assert.ok(source.includes(action), domain + ' deve registrar ' + action);
  }
  assert.ok(app.indexOf("loadScript('/legacy/actions/copilot.js'") < app.indexOf("loadScript('/app.js'"));
  assert.ok(legacy.includes("for (const domain of ['clients','team','services','settings','copilot'])"));
  assert.ok(legacy.includes('const handler=actionHandlers?.[domain]'));
  for (const action of ['new-client','deactivate-client','new-professional','deactivate-professional','new-service','deactivate-service','save-settings','new-user','reset-user-password','deactivate-user','ask-suggestion']) {
    assert.doesNotMatch(legacy, new RegExp("if\\(action==='?" + action + "'?\\)"));
  }
  assert.match(legacy, /dateBR,esc,applyBrandColor/);
});


test('dashboard, clientes, serviços e equipe têm telas React com ponte temporária para ações legadas', async () => {
  const root = path.resolve(__dirname, '..');
  const workspace = await fs.readFile(path.join(root, 'frontend/src/app/LegacyWorkspace.jsx'), 'utf8');
  const legacy = await fs.readFile(path.join(root, 'public/app.js'), 'utf8');
  const pages = {
    DashboardPage: await fs.readFile(path.join(root, 'frontend/src/modules/pages/DashboardPage.jsx'), 'utf8'),
    ClientsPage: await fs.readFile(path.join(root, 'frontend/src/modules/pages/ClientsPage.jsx'), 'utf8'),
    ServicesPage: await fs.readFile(path.join(root, 'frontend/src/modules/pages/ServicesPage.jsx'), 'utf8'),
    TeamPage: await fs.readFile(path.join(root, 'frontend/src/modules/pages/TeamPage.jsx'), 'utf8')
  };
  for (const [name, source] of Object.entries(pages)) {
    assert.match(source, /useEffect/);
    assert.match(source, /api\(/);
    assert.match(source, /data-action=/);
    assert.match(workspace, new RegExp(name));
  }
  assert.match(legacy, /role==='owner'\?\['dashboard','clients','team','services'\]/);
  assert.match(legacy, /role==='reception'\?\['clients','team','services'\]/);
  assert.match(legacy, /salaon:react-page/);
  assert.match(legacy, /salaon:legacy-page/);
  assert.match(legacy, /bindPageActions,navigate/);
  assert.match(workspace, /createRoot\(target\)/);
  assert.match(workspace, /bridge\.bindPageActions\(target\)/);
  assert.match(workspace, /pageRoot\?\.unmount/);
  assert.match(pages.ClientsPage, /data-action="client-history"/);
  assert.match(pages.ServicesPage, /data-action="edit-service"/);
  assert.match(pages.TeamPage, /data-action="pay-commission"/);
  assert.match(pages.DashboardPage, /api\('\/api\/dashboard\?month=/);
});

test('alerta de contexto do dashboard respeita as três colunas definidas no CSS', async () => {
  const root = path.resolve(__dirname, '..');
  const dashboard = await fs.readFile(path.join(root, 'frontend/src/modules/pages/DashboardPage.jsx'), 'utf8');
  const css = await fs.readFile(path.join(root, 'public/styles.css'), 'utf8');
  assert.match(dashboard, /className="nudge-icon" aria-hidden="true"/);
  assert.match(dashboard, /className="nudge-action"/);
  assert.match(css, /\.dashboard-nudge\{display:grid;grid-template-columns:30px minmax\(0,1fr\) auto/);
  assert.match(css, /\.nudge-icon\{display:grid;place-items:center/);
  assert.match(css, /@media\(max-width:520px\)\{\.dashboard-nudge\{grid-template-columns:28px minmax\(0,1fr\)/);
});

test('cliques em áreas comuns do app-shell não são confundidos com navegação', async () => {
  const root = path.resolve(__dirname, '..');
  const legacy = await fs.readFile(path.join(root, 'public/app.js'), 'utf8');
  assert.match(legacy, /class="app-shell ready" data-role="\'\+esc\(state\.user\.role\)\+'" data-current-page="\'\+esc\(state\.page\)\+'/);
  assert.match(legacy, /e\.target\.closest\('button\[data-action\],button\[data-page\]'\)/);
  assert.match(legacy, /!target\.contains\(b\)/);
  assert.doesNotMatch(legacy, /e\.target\.closest\('\[data-action\],\[data-page\]'\)/);
});

test('seletor do mês do dashboard mantém os meses seguintes ao período selecionado', async () => {
  const root = path.resolve(__dirname, '..');
  const dashboard = await fs.readFile(path.join(root, 'frontend/src/modules/pages/DashboardPage.jsx'), 'utf8');
  assert.match(dashboard, /function monthOptions\(\)/);
  assert.match(dashboard, /core\(\)\.today\(\)\.slice\(0, 7\)\.split\('-'\)\.map\(Number\)/);
  assert.doesNotMatch(dashboard, /selected\.split\('-'\)/);
  assert.match(dashboard, /monthOptions\(\)/);
});

test('ambiente espacial Glass mantém parallax, objetos ópticos e fallback acessível', async () => {
  const root = path.resolve(__dirname, '..');
  const scene = await fs.readFile(path.join(root, 'frontend/src/components/visual/GlassScene.jsx'), 'utf8');
  const glass = await fs.readFile(path.join(root, 'public/glass.css'), 'utf8');
  const effects = await fs.readFile(path.join(root, 'public/glass-fx.js'), 'utf8');
  assert.match(scene, /aria-hidden="true"/);
  assert.match(scene, /spatial-layer/);
  assert.match(scene, /spatial-sphere/);
  assert.match(scene, /spatial-ring/);
  assert.match(scene, /spatial-crystal/);
  assert.match(scene, /spatial-particle/);
  assert.match(glass, /\.glass-scene\{[\s\S]*z-index:0/);
  assert.match(glass, /--spatial-parallax-x/);
  assert.match(glass, /html\[data-theme="dark"\] \.spatial-sphere/);
  assert.match(glass, /prefers-reduced-motion:reduce/);
  assert.match(glass, /prefers-reduced-transparency:reduce/);
  assert.match(effects, /--spatial-parallax-x/);
  assert.match(effects, /\.app-sidebar/);
  assert.match(effects, /fx-pressed/);
});
