import app from './app.js';
import { sequelize } from './database.js';

/*
  Define a porta do servidor.

  Em produção, o Render define process.env.PORT automaticamente.
  Em desenvolvimento local, usa a porta 3000.
*/
const PORT = process.env.PORT || 3000;

/*
  Verifica a conexão PostgreSQL e inicia o servidor.
  Execute npm run db:migrate antes; o servidor não altera o schema.

  Se a conexão com o banco falhar, o erro é exibido no console
  e a aplicação é encerrada para evitar execução inconsistente.
*/
sequelize
  .authenticate()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Backend running on port ${PORT}`);
      console.log('Servidor rodando com CORS configurado corretamente!');
    });
  })
  .catch((error) => {
    console.error('Erro ao conectar com o banco:', error.message);
    process.exit(1);
  });
