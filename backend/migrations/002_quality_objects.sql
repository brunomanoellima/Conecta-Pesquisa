CREATE INDEX idx_users_role ON conecta.users(role);
CREATE INDEX idx_projects_docente_id ON conecta.projects(docente_id);
CREATE INDEX idx_projects_status ON conecta.projects(status);
CREATE INDEX idx_projects_tipo ON conecta.projects(tipo);
CREATE INDEX idx_projects_prazo ON conecta.projects(prazo_inscricao);
CREATE INDEX idx_applications_project_status ON conecta.applications(project_id, status);
CREATE INDEX idx_applications_discente_status ON conecta.applications(discente_id, status);
CREATE INDEX idx_mural_posts_project_created ON conecta.mural_posts(project_id, created_at);
CREATE INDEX idx_audit_logs_user_created ON conecta.audit_logs(user_id, created_at);

CREATE VIEW conecta.vw_open_projects WITH (security_invoker = true) AS
SELECT p.id, p.titulo, p.tipo, p.campus, p.status, p.prazo_inscricao,
  p.vagas_totais, p.vagas_ocupadas, u.nome AS docente_nome, u.email AS docente_email
FROM conecta.projects p LEFT JOIN conecta.users u ON u.id = p.docente_id
WHERE p.status = 'ABERTO' AND p.deleted_at IS NULL;

CREATE VIEW conecta.vw_application_summary WITH (security_invoker = true) AS
SELECT a.id, a.project_id, p.titulo AS projeto_titulo, a.discente_id,
  u.nome AS discente_nome, u.email AS discente_email, a.status, a.created_at
FROM conecta.applications a
JOIN conecta.projects p ON p.id = a.project_id
JOIN conecta.users u ON u.id = a.discente_id WHERE a.deleted_at IS NULL;

-- Equivalentes PostgreSQL das antigas stored procedures MySQL.
CREATE FUNCTION conecta.sp_count_applications_by_project(p_project_id integer)
RETURNS TABLE(status conecta.enum_applications_status, total bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT a.status, count(*) FROM conecta.applications a
  WHERE a.project_id = p_project_id AND a.deleted_at IS NULL GROUP BY a.status;
$$;
CREATE FUNCTION conecta.sp_list_open_projects()
RETURNS SETOF conecta.vw_open_projects
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT * FROM conecta.vw_open_projects ORDER BY prazo_inscricao ASC;
$$;
REVOKE ALL ON ALL TABLES IN SCHEMA conecta FROM PUBLIC;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA conecta FROM PUBLIC;
