import { migrateDatabase } from '../src/migrations.js';
import { sequelize } from '../src/database.js';

try {
  await migrateDatabase();
  console.log('Banco atualizado.');
} catch (error) {
  console.error('Falha na migração:', error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
