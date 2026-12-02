import 'dotenv/config';

export function databaseOptions(env) {
  if (env.NODE_ENV === 'test' && !env.TEST_DATABASE_URL) {
    return { url: 'sqlite::memory:', options: { logging: false } };
  }
  const url = env.NODE_ENV === 'test' ? env.TEST_DATABASE_URL : env.DATABASE_URL;
  if (!url) throw new Error('Configure DATABASE_URL com a conexão PostgreSQL do Supabase.');
  const parsed = new URL(url);
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
    throw new Error('DATABASE_URL precisa ser uma URL PostgreSQL.');
  }
  if (env.NODE_ENV === 'test' && !parsed.pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL precisa apontar para um banco com nome terminado em _test.');
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
  if (!local && env.DB_SSL === 'false') throw new Error('SSL é obrigatório para conexões remotas.');
  // O pg prioriza parâmetros SSL da URI; centralize a política neste objeto.
  for (const key of ['ssl', 'sslmode', 'sslcert', 'sslkey', 'sslrootcert']) parsed.searchParams.delete(key);
  const ssl = !local || env.DB_SSL === 'true';
  return {
    url: parsed.toString(),
    options: {
      dialect: 'postgres', logging: false,
      define: { schema: 'conecta' },
      pool: { max: 3, min: 0, idle: 10000, acquire: 30000 },
      dialectOptions: {
        ...(ssl ? { ssl: { rejectUnauthorized: true, ...(env.DB_SSL_CA ? { ca: env.DB_SSL_CA.replace(/\\n/g, '\n') } : {}) } } : {}),
        application_name: 'conecta-pesquisa',
      },
    },
  };
}
