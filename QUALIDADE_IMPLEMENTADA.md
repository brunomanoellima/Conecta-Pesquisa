# Melhorias implementadas conforme o checklist

Este arquivo registra as correções feitas no projeto Conecta Pesquisa conforme as pendências apontadas no checklist de implementação.

## 1. Mensagens ao usuário com ícones

Foram substituídas as mensagens nativas do navegador (`alert`, `confirm` e `prompt`) por modais próprios no frontend.

Arquivos alterados:

- `frontend/src/App.jsx`
- `frontend/src/pages/Dashboard.jsx`

Foram adicionados:

- Modal de sucesso com ícone de confirmação.
- Modal de erro com ícone de alerta.
- Modal de aviso com ícone adequado.
- Modal de confirmação com ícone de pergunta/atenção.
- Modal de entrada de texto para substituir `prompt`.

## 2. Comentários e padronização do código

Foram adicionados comentários explicativos em pontos críticos do backend e frontend, principalmente em:

- Configuração de CORS.
- Rotas de saúde da API.
- Middleware de autenticação.
- Objetos de qualidade do banco de dados.
- Mensagens centralizadas do frontend.
- Modelos e associações do Sequelize.

## 3. Tratamento de erros robusto

Foram mantidos e ampliados os blocos `try/catch` nas rotas principais.

Também foram adicionados tratamentos globais no backend:

- `process.on('unhandledRejection')`
- `process.on('uncaughtException')`

Isso evita falhas silenciosas e melhora o diagnóstico em produção.

## 4. Índices no banco de dados

Foram implementados índices para melhorar o desempenho das consultas mais usadas:

- Login e busca por usuário.
- Filtro por papel do usuário.
- Listagem de projetos por docente, status, tipo e prazo.
- Candidaturas por projeto, discente e status.
- Posts do mural por projeto e data.
- Auditoria por usuário e data.

Arquivos da implementação PostgreSQL atual:

- `backend/src/models.js`
- `backend/src/migrations.js`
- `backend/migrations/001_initial.sql`
- `backend/migrations/002_quality_objects.sql`

Os scripts da implementação MySQL anterior ficam em `backend/sql/legacy-mysql/` como histórico. O módulo `backend/src/databaseQuality.js` encaminha chamadas antigas para o executor de migrações.

## 5. Views e funções SQL no PostgreSQL

Foram criadas as views:

- `vw_open_projects`
- `vw_application_summary`

As antigas stored procedures MySQL foram convertidas nas funções PostgreSQL:

- `conecta.sp_count_applications_by_project(integer)`
- `conecta.sp_list_open_projects()`

Na versão atual, migrações PostgreSQL criam esses objetos antes do deploy e falhas interrompem a migração. As procedures MySQL foram convertidas em funções SQL no schema `conecta`. O servidor não altera o schema na inicialização.

## 6. Arquivos de ambiente

Foram adicionados exemplos de configuração:

- `backend/.env.example`
- `frontend/.env.example`

Também foi corrigido o `.gitignore` para evitar envio de `.env` e `node_modules` ao GitHub.

## 7. Validação realizada

Foi executado o build do frontend com sucesso:

```bash
cd frontend
npm run build
```

Também foi verificada a sintaxe do backend:

```bash
cd backend
node --check src/server.js
node --check src/databaseQuality.js
```


## 8. Correções do Plano de Gerenciamento da Qualidade (Projeto Final de GPS)

Os defeitos e não conformidades registrados no Plano de Gerenciamento da Qualidade foram corrigidos no backend:

| Registro | Correção |
|---|---|
| D01 / NC01 | Encerrar projeto verifica se o docente é o dono (403 para outros) e registra a ação na auditoria. |
| D02 / NC02 | Criar e editar projeto exigem prazo de inscrição futuro; a candidatura é recusada após o prazo. Projeto concluído não pode ser editado. |
| D03 / NC02 | Candidatura exige perfil mínimo (curso, período e habilidades). Links do perfil precisam começar com `http://` ou `https://`. |
| D04 / NC01 / NC03 | Decisão sobre candidatura só pelo docente dono, com transições válidas; remover participante exige motivo; a ocupação de vagas usa transação e atualização condicional, então aceites repetidos ou simultâneos não ultrapassam o limite. |
| D05 / NC04 | Suíte de testes automatizados da API (`backend/test/api.test.js`), cobrindo os casos T01 a T08 do plano. |

Também foram feitos:

- Lista de campos permitidos ao criar/editar projeto e perfil (o cliente não altera `docente_id`, `status`, `vagas_ocupadas` nem `user_id`).
- Mural do projeto restrito ao docente dono.
- Registro em auditoria de candidatura, decisão e encerramento (RN-16).
- O `server.js` passou a apenas iniciar o servidor; as rotas ficam em `src/app.js` e as regras de negócio em `src/rules.js`.

### Como rodar os testes

```bash
cd backend
npm install
npm test
```

Os testes usam um SQLite em memória (`NODE_ENV=test`) e não acessam o banco de produção.


## 9. Migração de MySQL para PostgreSQL hospedado no Supabase

- Migração integrada à `main` em 2 de dezembro de 2026: PostgreSQL é o banco e Supabase é a hospedagem.
- Driver `pg` e conexão `DATABASE_URL`, com SSL e certificado CA configurado em `DB_SSL_CA` no Render.
- Schema privado `conecta`, RLS e migrações transacionais versionadas.
- Índices, views e funções PostgreSQL; scripts anteriores arquivados em `backend/sql/legacy-mysql/`.
- Restrições de candidatura e perfil únicos e integridade de vagas no banco.
- CORS configurável, readiness em `/api/ready` e fallback de rotas na Vercel.
- Importação opcional do MySQL para destino vazio, preservando IDs e hashes.
- A suíte pode executar em SQLite e em PostgreSQL dedicado; CI valida ambos e o build do front.
- Deploy da API no Render verificado como `Live`; `/api/ready` retornou HTTP 200 com `database: connected`. O frontend continua na Vercel.
- A criação da estrutura e a ativação da conexão foram concluídas; a importação dos registros MySQL permanece uma etapa separada.
- Guia de configuração em [DEPLOY_SUPABASE.md](DEPLOY_SUPABASE.md).
