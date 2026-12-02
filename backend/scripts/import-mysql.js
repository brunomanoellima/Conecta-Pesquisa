import mysql from 'mysql2/promise';
import { sequelize } from '../src/database.js';

// Importe só em destino vazio. IDs, vínculos, hashes bcrypt e exclusões são preservados.
const tables = {
  users: ['id', 'nome', 'email', 'password_hash', 'role', 'created_at', 'updated_at', 'deleted_at'],
  profiles: ['id', 'user_id', 'curso', 'campus', 'periodo', 'telefone', 'habilidades', 'link_lattes', 'link_github', 'created_at', 'updated_at', 'deleted_at'],
  projects: ['id', 'docente_id', 'titulo', 'descricao', 'objetivos', 'requisitos', 'tipo', 'campus', 'carga_horaria', 'status', 'prazo_inscricao', 'vagas_totais', 'vagas_ocupadas', 'created_at', 'updated_at', 'deleted_at'],
  applications: ['id', 'project_id', 'discente_id', 'mensagem', 'status', 'removal_reason', 'created_at', 'deleted_at'],
  mural_posts: ['id', 'project_id', 'user_id', 'content', 'created_at', 'updated_at'],
  audit_logs: ['id', 'user_id', 'action', 'details', 'created_at'],
};
let source;
try {
  if (!process.env.MYSQL_SOURCE_URL) throw new Error('Configure MYSQL_SOURCE_URL.');
  // O banco antigo grava DATETIME; ajuste o fuso se não usava UTC.
  source = await mysql.createConnection({ uri: process.env.MYSQL_SOURCE_URL, timezone: process.env.MYSQL_SOURCE_TIMEZONE || 'Z' });
  await source.query('START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY');
  const snapshot = {};
  for (const table of Object.keys(tables)) {
    [snapshot[table]] = await source.query(`SELECT * FROM \`${table}\` ORDER BY id`);
  }
  await source.commit();

  await sequelize.transaction(async (transaction) => {
    await sequelize.query('SELECT pg_advisory_xact_lock(148372651)', { transaction });
    for (const table of Object.keys(tables)) {
      const [[{ count }]] = await sequelize.query(`SELECT count(*) FROM conecta."${table}"`, { transaction });
      if (Number(count)) throw new Error(`Destino não está vazio (${table}); importação cancelada.`);
    }
    for (const [table, columns] of Object.entries(tables)) {
      for (const row of snapshot[table]) {
        const values = columns.map((column) => {
          if (row[column] === undefined) throw new Error(`Coluna ausente na origem: ${table}.${column}`);
          // Os schemas gratuitos antigos permitiam timestamps nulos.
          return row[column] ?? (['created_at', 'updated_at'].includes(column) ? new Date() : null);
        });
        await sequelize.query(
          `INSERT INTO conecta."${table}" (${columns.map((c) => `"${c}"`).join(',')}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(',')})`,
          { bind: values, transaction },
        );
      }
      await sequelize.query(`SELECT setval(pg_get_serial_sequence('conecta.${table}', 'id'), coalesce(max(id), 1), max(id) IS NOT NULL) FROM conecta."${table}"`, { transaction });
      console.log(`${table}: ${snapshot[table].length} registros importados.`);
    }
  });
  console.log('Importação concluída. Banco MySQL de origem não foi alterado.');
} catch (error) {
  console.error('Importação cancelada (transação PostgreSQL revertida):', error.message);
  process.exitCode = 1;
} finally {
  if (source) await source.end();
  await sequelize.close();
}
