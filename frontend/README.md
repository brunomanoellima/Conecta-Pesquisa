# Frontend Conecta Pesquisa

React, Vite e React Router. Requer Node.js 22 ou superior.

```sh
npm ci
npm run dev
```

Copie `.env.example` para `.env.local` e configure `VITE_API_URL` com a URL da API Express terminada em `/api`. Localmente, sem essa variável, o front usa `http://localhost:3000/api`.

Na Vercel, selecione a raiz `frontend`, preset Vite, build `npm run build` e saída `dist`. Configure `VITE_API_URL` e faça um novo deploy depois de alterá-la. O arquivo `vercel.json` permite abrir as rotas da SPA diretamente.

A senha PostgreSQL, `DATABASE_URL`, `JWT_SECRET` e chaves privilegiadas do Supabase pertencem somente ao backend. Consulte o [guia de deploy](../DEPLOY_SUPABASE.md).
