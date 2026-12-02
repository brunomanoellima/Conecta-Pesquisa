import { readFile, readdir } from 'node:fs/promises';
import { sequelize } from './database.js';

export async function migrateDatabase() {
  if (sequelize.getDialect() !== 'postgres') throw new Error('Migrações exigem PostgreSQL.');
  const directory = new URL('../migrations/', import.meta.url);
  const files = (await readdir(directory)).filter((name) => /^\d+.*\.sql$/.test(name)).sort();
  await sequelize.transaction(async (transaction) => {
    // O bloqueio transacional funciona também com o pooler do Supabase.
    await sequelize.query('SELECT pg_advisory_xact_lock(148372651)', { transaction });
    await sequelize.query(`
      CREATE SCHEMA IF NOT EXISTS conecta;
      REVOKE ALL ON SCHEMA conecta FROM PUBLIC;
      CREATE TABLE IF NOT EXISTS conecta.schema_migrations (
        name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now()
      );`, { transaction });
    const [applied] = await sequelize.query('SELECT name FROM conecta.schema_migrations', { transaction });
    for (const name of files) {
      if (applied.some((row) => row.name === name)) continue;
      await sequelize.query(await readFile(new URL(name, directory), 'utf8'), { transaction });
      await sequelize.query('INSERT INTO conecta.schema_migrations (name) VALUES ($1)', { bind: [name], transaction });
      console.log(`Migração aplicada: ${name}`);
    }
  });
}
