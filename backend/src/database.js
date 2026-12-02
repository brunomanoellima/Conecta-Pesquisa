import { Sequelize } from 'sequelize';
import { databaseOptions } from './databaseConfig.js';

const config = databaseOptions(process.env);
export const sequelize = new Sequelize(config.url, config.options);

// PostgreSQL usa transações e bloqueios; SQLite em memória serializa transações.
let filaSqlite = Promise.resolve();

export const runTransaction = (fn) => {
  if (sequelize.getDialect() !== 'sqlite') return sequelize.transaction(fn);
  const execucao = filaSqlite.then(() => sequelize.transaction(fn));
  filaSqlite = execucao.catch(() => {});
  return execucao;
};
