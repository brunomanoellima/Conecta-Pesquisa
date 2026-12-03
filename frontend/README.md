# Frontend Conecta Pesquisa

React, Vite e React Router. Requer Node.js 22 ou superior.

```sh
npm ci
npm run dev
```

Copie `.env.example` para `.env.local` e configure `VITE_API_URL` com a URL da API Express terminada em `/api`. Localmente, sem essa variável, o front usa `http://localhost:3000/api`.

Na Vercel, selecione a raiz `frontend`, preset Vite, build `npm run build` e saída `dist`. Configure `VITE_API_URL` e faça um novo deploy depois de alterá-la. O arquivo `vercel.json` permite abrir as rotas da SPA diretamente.

O banco de dados da aplicação é **PostgreSQL, hospedado no Supabase**. O frontend na Vercel se comunica com a API Express no Render; é a API que acessa o banco.

Nesta implantação, `VITE_API_URL` aponta para `https://conecta-pesquisa-1.onrender.com/api`.

A senha PostgreSQL, `DATABASE_URL`, `DB_SSL_CA`, `JWT_SECRET` e chaves privilegiadas do Supabase pertencem somente ao backend. Consulte o [guia de deploy](../DEPLOY_SUPABASE.md).

## Navegação e interação

O logo retorna ao início do dashboard. O catálogo fica em **Explorar projetos**, com busca, filtros de área e status. **Meu espaço** reúne candidaturas e murais (aluno) ou candidaturas e gestão de equipes (professor). O perfil do aluno fica no menu da conta.

Os destaques abrem o projeto escolhido diretamente. Os detalhes se expandem do card para uma janela de tela cheia, com retorno pelo botão **Voltar** ou pela tecla **Esc**. Botões e links crescem levemente ao passar o mouse. As animações respeitam a preferência do sistema por movimento reduzido.
