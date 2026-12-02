// Índices, views e funções PostgreSQL são aplicados pelas migrações versionadas.
// Mantido para compatibilidade com scripts antigos que importavam este módulo.
export { migrateDatabase as ensureDatabaseQualityObjects } from './migrations.js';
