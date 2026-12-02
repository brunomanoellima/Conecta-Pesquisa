# Diagrama de implantação

O diagrama segue o estilo UML de nós tridimensionais, com os ambientes de execução e artefatos dentro de cada nó.

- [SVG vetorial](deployment.svg): usado na documentação e adequado para ampliar ou imprimir.
- [PNG em alta resolução](deployment.png): 3040 × 1860 pixels, com fundo branco.
- [Arquivo editável do diagrams.net](deployment.drawio): abra em Arquivo → Abrir de → Dispositivo no diagrams.net.

A implantação representa o computador do docente ou discente, a Vercel servindo o build estático, a API Express no Render e o PostgreSQL hospedado no Supabase. O navegador chama a API diretamente; a conexão ao banco pertence à API.

As conexões externas usam HTTPS na porta 443 e PostgreSQL pelo Session pooler na porta 5432, com SSL/TLS e certificado CA validado. O schema da aplicação é `conecta`.
