# PostgreSQL no Supabase, API no Render e frontend na Vercel

## Arquitetura

Desde 2 de dezembro de 2026, o banco de dados da aplicação é **PostgreSQL**, substituindo o MySQL. O PostgreSQL é hospedado no **Supabase**. O frontend React/Vite está na **Vercel**, e a API Express/Sequelize está no **Render**.

A API usa o driver `pg` para acessar o schema privado `conecta` por SSL, validando a cadeia de certificados com a CA fornecida pelo Supabase. A URI e as credenciais do banco ficam somente no backend.

![Diagrama de implantação UML do Conecta Pesquisa](docs/diagrams/deployment.svg)

[Baixar PNG](docs/diagrams/deployment.png) · [Editar no diagrams.net](docs/diagrams/deployment.drawio)

O navegador recebe os arquivos estáticos da Vercel por HTTPS e executa a aplicação React. As chamadas REST são enviadas diretamente à API no Render, usando HTTPS e JWT. A API se conecta ao PostgreSQL no Supabase pelo Session pooler, na porta 5432, com SSL/TLS e certificado CA validado.

Esta mudança usa o banco PostgreSQL do Supabase. O login continua na API com JWT e bcrypt; não usa Supabase Auth. Não é necessário adicionar `supabase-js`, chave anon ou service_role ao frontend.

## 1. Criar o banco

1. No Supabase, selecione sua organização e crie um projeto. Para este protótipo, o plano Free é suficiente como ponto de partida; confira os limites da conta antes de escolher um plano pago.
2. Guarde a senha do banco em um gerenciador de senhas.
3. Abra **Connect → Session pooler** e copie a URI PostgreSQL, na porta **5432**. Esse endpoint funciona em redes IPv4 de serviços Node persistentes. Copie o host e o usuário mostrados no painel; eles variam entre projetos.
4. Substitua a senha na URI, codificando caracteres especiais (percent-encoding). Não publique essa URI no GitHub nem em variáveis `VITE_*`.

## 2. Configurar e criar as tabelas

Requer Node.js 22 ou superior. Em `backend`, copie `.env.example` para `.env` e preencha:

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | URI do Session pooler do Supabase |
| `DB_SSL` | `true` em produção; certificados são validados |
| `DB_SSL_CA` | Certificado CA do Supabase; configurado no Render para validar a cadeia SSL do pooler usado nesta implantação |
| `JWT_SECRET` | Segredo longo e aleatório da API; preserve o atual se quiser manter tokens existentes válidos |
| `CORS_ORIGINS` | Origens exatas separadas por vírgulas, por exemplo `https://conecta-pesquisa.vercel.app,http://localhost:5173` |
| `PORT` | `3000` localmente; em hospedagem, use a porta fornecida pelo serviço |

```sh
cd backend
npm ci
npm run db:migrate
npm start
```

As migrações criam tabelas, enums, índices, duas views e duas funções SQL no schema privado `conecta`. As funções substituem as antigas procedures MySQL e são chamadas com `SELECT * FROM conecta.sp_list_open_projects()` ou `SELECT * FROM conecta.sp_count_applications_by_project(1)`.

Cada migração é registrada em `conecta.schema_migrations`. Uma nova execução aplica apenas arquivos pendentes. O processo usa transação e bloqueio para evitar duas aplicações simultâneas. O servidor apenas verifica a conexão ao iniciar, sem `sync`, `alter` ou `force` em produção.

Não adicione `conecta` aos schemas expostos da Data API. O acesso público ao schema é revogado e as tabelas têm RLS sem políticas públicas. A conexão do backend deve ser a proprietária das tabelas (a URI `postgres.PROJECT_REF` do painel). As permissões de docentes e discentes continuam sendo verificadas pela API.

No Table Editor, selecione o schema `conecta` para ver as tabelas.

### Certificado SSL usado no Render

No painel do Supabase, abra **Database → Settings → SSL configuration → Download certificate**. Copie o conteúdo completo do certificado, incluindo `-----BEGIN CERTIFICATE-----` e `-----END CERTIFICATE-----`, para `DB_SSL_CA` no Render. O valor pode conter quebras de linha reais ou sequências literais `\n`, que o backend converte para quebras de linha.

Depois de salvar, confirme que `DB_SSL_CA` contém o certificado completo. No deploy desta aplicação, a falta dessa CA causava `self-signed certificate in certificate chain`; a configuração da CA resolveu a falha mantendo a validação SSL ativa.

## 3. Importar dados existentes do MySQL, se houver

Criar as tabelas não transfere registros. Antes do corte, faça backup do MySQL e pause escritas da API antiga. A importação requer um destino novo, com as migrações aplicadas e as seis tabelas da aplicação vazias.

Instale também as dependências de desenvolvimento (`npm ci`, sem `--omit=dev`) e defina `MYSQL_SOURCE_URL` no `.env` local. A configuração antiga `DB_HOST`/`DB_NAME`/`DB_USER`/`DB_PASS` não é mais usada pelo servidor.

```sh
cd backend
npm run db:import:mysql
```

O script lê um snapshot somente leitura do MySQL, preserva IDs, hashes bcrypt, vínculos e exclusões lógicas, e ajusta as sequências PostgreSQL. Todas as inserções ficam em uma transação. Ele recusa destino com dados e não altera a origem. Para os antigos schemas gratuitos, timestamps nulos recebem a data da importação. Os `DATETIME` da origem são interpretados como UTC; configure `MYSQL_SOURCE_TIMEZONE` com o deslocamento usado no banco antigo, se necessário (por exemplo, `-04:00`).

Este importador carrega os registros em memória e é destinado ao volume de um protótipo. Duplicidades de candidatura/perfil, órfãos e contagens inválidas de vagas fazem a transação falhar: corrija esses dados antes de tentar novamente. Confira contagens, login, projetos, candidaturas e murais antes de abrir o sistema. Remova `MYSQL_SOURCE_URL` do ambiente após a importação.

## 4. Publicar a API no Render

A migração já está integrada à branch `main`. No serviço do Render, use essa branch e configure:

- **Root Directory:** `backend`
- **Build Command:** `npm ci --omit=dev && npm run db:migrate`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/ready`
- **Environment:** `NODE_ENV=production`, `DATABASE_URL`, `DB_SSL=true`, `DB_SSL_CA`, `JWT_SECRET` e `CORS_ORIGINS`.

Para importar dados, execute a importação localmente antes de trocar a API antiga para o novo banco. `/api/health` verifica o processo; `/api/ready` retorna 200 somente se a tabela de usuários também estiver acessível.

## 5. Publicar o frontend na Vercel

- **Root Directory:** `frontend`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_API_URL=https://conecta-pesquisa-1.onrender.com/api` nesta implantação; em outro ambiente, substitua pela URL da API correspondente.

Configure `VITE_API_URL` nos ambientes desejados (Production e, se usado, Preview). Ela é incorporada ao build: faça um novo deploy depois de alterá-la. Adicione a origem exata do preview em `CORS_ORIGINS` quando precisar testá-lo.

O `frontend/vercel.json` direciona as rotas da SPA para `index.html`. As chamadas de API usam `VITE_API_URL`; a Vercel não hospeda automaticamente a API Express nesta configuração.

## Validação e retorno

```sh
cd backend
npm test
```

Por padrão, a suíte usa SQLite em memória e ignora `DATABASE_URL`. Para testar as migrações e a mesma API em PostgreSQL, defina `TEST_DATABASE_URL` apontando para um banco dedicado cujo nome termine em `_test`; use uma base nova a cada execução. Nunca use dados reais de produção na suíte.

```sh
cd frontend
npm ci
npm run build
```

Após o deploy, confira `/api/ready`, login de docente e discente, criação de projeto, candidatura, aceite e mural. Para retornar ao sistema anterior, mantenha backup e configuração MySQL, restaure a revisão anterior da API e aponte o front para ela. Escritas feitas no Supabase depois do corte precisam ser conciliadas antes desse retorno; as migrações não fazem sincronização entre os dois bancos.

## Implantação verificada em 2 de dezembro de 2026

| Item | Resultado verificado |
| --- | --- |
| API no Render | Deploy com status `Live` |
| `/api/health` | HTTP 200 |
| `/api/ready` | HTTP 200, com `database: connected` |
| CORS da Vercel | Preflight HTTP 204 com a origem `https://conecta-pesquisa.vercel.app` liberada |
| Rota protegida sem token | HTTP 401 |
| Login com usuário inexistente | HTTP 401, sem criar registros |
| Frontend na Vercel | Deploy aprovado e rota da SPA respondendo HTTP 200 |

A estrutura PostgreSQL foi criada e a conexão está ativa. A importação de registros do banco MySQL anterior não foi executada nesta implantação; o procedimento da seção 3 é uma etapa separada.

## Referências

- [Conexões PostgreSQL no Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Drivers por dialeto no Sequelize 6](https://sequelize.org/docs/v6/other-topics/dialect-specific-things/)
- [Vite na Vercel](https://vercel.com/docs/frameworks/frontend/vite)
