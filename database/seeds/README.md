# Dados demonstrativos do SalaON

O cenário fictício é criado exclusivamente por `database/seeds/demo.sql`, no PostgreSQL do Supabase. O frontend não contém registros demonstrativos embutidos: as telas consultam os endpoints da API.

## Preparar a conta proprietária

1. Na cópia local do repositório, execute `node scripts/generate-demo-password-hash.js`.
2. Digite uma senha forte com pelo menos 6 caracteres. A digitação não aparece no terminal.
3. Copie o hash gerado e substitua `COLE_AQUI_O_HASH_PBKDF2_GERADO` pelo hash em `database/seeds/demo.sql`.
4. Não faça commit do arquivo SQL depois de inserir o hash.

O utilitário local gera somente o hash PBKDF2 compatível com `src/auth.js`; não acessa o banco e não insere registros.

## Executar no Supabase

1. Abra o SQL Editor do projeto SalaON.
2. Cole o conteúdo de `database/seeds/demo.sql`, já com o hash substituído.
3. Execute o SQL uma única vez.

O arquivo cria um salão separado chamado **SalaON Estúdio de Beleza (Demonstração)** e popula somente os registros vinculados a esse salão. Não altera nem remove dados de outros salões. Se o cenário já existir, a execução seguinte encerra sem duplicar registros.

A conta criada é `dona@salaon.local`. Use a senha que você digitou ao gerar o hash. O primeiro acesso exige a troca da senha; a senha inicial e a nova senha devem ter pelo menos 6 caracteres.

## Conteúdo

- 1 salão demonstrativo e 1 conta proprietária (`dona@salaon.local`);
- 2 profissionais e 3 clientes fictícios;
- 29 serviços e 7 categorias financeiras;
- 6 formas de pagamento (a opção Manual fica inativa);
- 8 agendamentos (5 concluídos e 3 futuros);
- 10 lançamentos financeiros e 5 comissões.

**Importante:** use este cenário somente para demonstração. Não reutilize dados ou credenciais fictícias em um salão real.

O seed não cria contas de acesso para as profissionais nem para as clientes. A dona pode criar acessos de equipe em **Configurações → Acessos e papéis**. O fluxo de criação de conta de cliente não está disponível nesta versão.
