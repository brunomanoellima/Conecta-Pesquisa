# Diagramas do Conecta Pesquisa

Os diagramas representam o código e as migrações PostgreSQL atuais. Todos têm fundo branco, versão vetorial, PNG em alta resolução e arquivo editável do diagrams.net.

| Diagrama | Vetorial | Imagem | Editável |
| --- | --- | --- | --- |
| Implantação | [SVG](deployment.svg) | [PNG](deployment.png) | [drawio](deployment.drawio) |
| Entidade-Relacionamento | [SVG](der.svg) | [PNG](der.png) | [drawio](der.drawio) |
| Componentes | [SVG](components.svg) | [PNG](components.png) | [drawio](components.drawio) |

Para editar, abra o arquivo `.drawio` em Arquivo → Abrir de → Dispositivo no diagrams.net.

## Implantação

O estilo UML usa nós tridimensionais com ambientes de execução e artefatos internos. O navegador recebe o frontend da Vercel e chama diretamente a API Express no Render. Somente a API acessa o PostgreSQL hospedado no Supabase, pelo Session pooler na porta 5432, com SSL/TLS e CA validada. O PNG tem 3040 × 1860 pixels.

## DER físico

O estilo usa tabelas com colunas de chaves, atributos e tipos PostgreSQL, além de cardinalidades em pé de galinha. A fonte é `backend/migrations/001_initial.sql`; a tabela técnica `schema_migrations` é definida em `backend/src/migrations.js`. O diagrama contém as sete tabelas do schema `conecta`, seus 57 atributos e as seis chaves estrangeiras declaradas. O PNG tem 3900 × 2460 pixels.

- `PK`: chave primária; `FK`: chave estrangeira; `U`: unicidade; `N`: coluna que permite `NULL`.
- `U*`: índice único parcial, válido somente quando `deleted_at IS NULL`. Aplica-se a `profiles(user_id)` e à combinação `applications(project_id, discente_id)`.
- A cardinalidade física de `users` para `profiles` considera todo o histórico: um usuário pode ter vários perfis excluídos, mas no máximo um perfil ativo.
- `audit_logs.user_id` é uma referência lógica usada pela aplicação e não tem FK declarada na migração; por isso não há uma associação física desenhada para esse campo.
- `schema_migrations` controla versões de migrações e não possui relacionamentos com as tabelas da aplicação.
- Docentes e discentes são representados pelo campo `users.role`.

## Componentes

O estilo UML usa componentes com as duas abas laterais, dependências tracejadas e interfaces requerida/fornecida em encaixe e círculo. O PNG tem 2760 × 2355 pixels.

O frontend corresponde a `frontend/src/App.jsx` e ao cliente Axios em `frontend/src/api.js`. Autenticação, perfis, projetos, candidaturas, mural e auditoria representam responsabilidades lógicas implementadas em `backend/src/app.js`. A auditoria é interna à API.

A segurança é fornecida pelas bibliotecas `jsonwebtoken` e `bcryptjs`; as validações ficam em `rules.js`; a persistência usa `models.js`, `database.js`, Sequelize e o driver `pg`. As interfaces representam essas dependências lógicas do código. O PostgreSQL hospedado no Supabase fornece a conexão de banco usada pela persistência.
