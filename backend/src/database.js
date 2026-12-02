import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
dotenv.config();

const useSSL = process.env.DB_SSL === 'true';

/*
  Nos testes automatizados (NODE_ENV=test) é usado um SQLite em memória,
  para que a suíte rode sem depender do MySQL de produção.
*/
export const sequelize = process.env.NODE_ENV === 'test'
  ? new Sequelize('sqlite::memory:', { logging: false })
  : new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    dialect: 'mysql',
    logging: false,
    dialectOptions: useSSL
      ? {
          ssl: {
            require: true,
            rejectUnauthorized: false,
          },
        }
      : {},
  }
);

/*
  Executa uma transação. No MySQL as transações rodam em paralelo e a
  atualização condicional de vagas garante a consistência. O SQLite dos testes
  usa uma única conexão, então lá as transações entram numa fila.
*/
let filaSqlite = Promise.resolve();

export const runTransaction = (fn) => {
  if (sequelize.getDialect() !== 'sqlite') return sequelize.transaction(fn);
  const execucao = filaSqlite.then(() => sequelize.transaction(fn));
  filaSqlite = execucao.catch(() => {});
  return execucao;
};
