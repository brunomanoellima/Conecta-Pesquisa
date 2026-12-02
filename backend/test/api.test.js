/*
  Testes automatizados da API (Plano de Gerenciamento da Qualidade, D05 e NC04).
  Cada bloco corresponde a um caso do plano de testes (T01 a T08).
  Rodam num SQLite em memória: npm test
*/
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'segredo-de-teste';

import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

const { sequelize } = await import('../src/database.js');
const { default: app } = await import('../src/app.js');
const { Project, Application, AuditLog } = await import('../src/models.js');

const api = request(app);
const amanha = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const ontem = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

let seq = 0;
const novoUsuario = async (role, perfilCompleto = true) => {
  seq += 1;
  const email = `${role}${seq}@ufam.edu.br`;
  await api.post('/api/auth/register').send({ nome: `${role} ${seq}`, email, password: '123456', role }).expect(200);
  const { body } = await api.post('/api/auth/login').send({ email, password: '123456' }).expect(200);
  const h = { Authorization: `Bearer ${body.token}` };
  if (role === 'discente' && perfilCompleto) {
    await api.put('/api/profile').set(h).send({ curso: 'Sistemas de Informação', periodo: '7', habilidades: '["React"]' }).expect(200);
  }
  return { h, id: body.user.id };
};

const novoProjeto = (h, extra = {}) =>
  api.post('/api/projects').set(h).send({ titulo: 'Projeto de teste', tipo: 'PESQUISA', prazo_inscricao: amanha, vagas_totais: 1, ...extra });

before(async () => {
  if (sequelize.getDialect() === 'postgres') {
    const { migrateDatabase } = await import('../src/migrations.js');
    await migrateDatabase();
    await migrateDatabase(); // Executar novamente não recria nem apaga tabelas.
  } else {
    await sequelize.sync({ force: true });
  }
});
after(async () => { await sequelize.close(); });
beforeEach(() => { seq += 100; });

test('T01 – login e papéis: sem token 401, papel errado 403', async () => {
  await api.get('/api/projects').expect(401);
  const aluno = await novoUsuario('discente');
  await novoProjeto(aluno.h).expect(403);
});

test('T02 – criar projeto: dados válidos aceitos; faltantes ou prazo vencido rejeitados', async () => {
  const doc = await novoUsuario('docente');
  const { body } = await novoProjeto(doc.h).expect(200);
  assert.equal(body.status, 'ABERTO');
  await api.post('/api/projects').set(doc.h).send({ titulo: 'Sem prazo', tipo: 'PESQUISA' }).expect(400);
  await novoProjeto(doc.h, { prazo_inscricao: ontem }).expect(400);
  // campos de controle enviados pelo cliente são ignorados
  const r = await novoProjeto(doc.h, { vagas_ocupadas: 5, status: 'CONCLUIDO', docente_id: 999 }).expect(200);
  assert.equal(r.body.vagas_ocupadas, 0);
  assert.equal(r.body.status, 'ABERTO');
  assert.equal(r.body.docente_id, doc.id);
});

test('T03 – editar projeto: só o dono, só aberto e com prazo válido', async () => {
  const dono = await novoUsuario('docente');
  const outro = await novoUsuario('docente');
  const { body: p } = await novoProjeto(dono.h).expect(200);
  await api.put(`/api/projects/${p.id}`).set(outro.h).send({ titulo: 'Invasão' }).expect(403);
  await api.put(`/api/projects/${p.id}`).set(dono.h).send({ prazo_inscricao: ontem }).expect(400);
  await api.put(`/api/projects/${p.id}`).set(dono.h).send({ titulo: 'Novo título' }).expect(200);
  await api.post(`/api/projects/${p.id}/close`).set(dono.h).expect(200);
  await api.put(`/api/projects/${p.id}`).set(dono.h).send({ titulo: 'Depois de concluído' }).expect(400);
});

test('T04 – inscrição: perfil mínimo, prazo e uma candidatura por projeto', async () => {
  const doc = await novoUsuario('docente');
  const { body: p } = await novoProjeto(doc.h).expect(200);
  const semPerfil = await novoUsuario('discente', false);
  const r = await api.post(`/api/projects/${p.id}/apply`).set(semPerfil.h).send({ mensagem: 'Oi' }).expect(400);
  assert.match(r.body.error, /Complete seu perfil/);

  const aluno = await novoUsuario('discente');
  await api.post(`/api/projects/${p.id}/apply`).set(aluno.h).send({ mensagem: 'Oi' }).expect(200);
  await api.post(`/api/projects/${p.id}/apply`).set(aluno.h).send({ mensagem: 'De novo' }).expect(400);

  await Project.update({ prazo_inscricao: ontem }, { where: { id: p.id } });
  const outro = await novoUsuario('discente');
  const v = await api.post(`/api/projects/${p.id}/apply`).set(outro.h).send({ mensagem: 'Atrasado' }).expect(400);
  assert.match(v.body.error, /prazo/);
});

test('T05 – vagas: aceites simultâneos não excedem; aceite repetido não duplica', async () => {
  const doc = await novoUsuario('docente');
  const { body: p } = await novoProjeto(doc.h, { vagas_totais: 1 }).expect(200);
  const ids = [];
  for (let i = 0; i < 3; i += 1) {
    const a = await novoUsuario('discente');
    const { body } = await api.post(`/api/projects/${p.id}/apply`).set(a.h).send({ mensagem: 'Quero' }).expect(200);
    ids.push(body.id);
  }
  const respostas = await Promise.all(ids.map((id) => api.put(`/api/applications/${id}`).set(doc.h).send({ status: 'ACEITA' })));
  assert.equal(respostas.filter((r) => r.status === 200).length, 1);
  const aceita = ids[respostas.findIndex((r) => r.status === 200)];
  await api.put(`/api/applications/${aceita}`).set(doc.h).send({ status: 'ACEITA' }).expect(400);
  const proj = await Project.findByPk(p.id);
  assert.equal(proj.vagas_ocupadas, 1);
});

test('T06 – encerrar projeto: outro docente 403; dono encerra e pendentes são atualizadas', async () => {
  const dono = await novoUsuario('docente');
  const outro = await novoUsuario('docente');
  const { body: p } = await novoProjeto(dono.h).expect(200);
  const aluno = await novoUsuario('discente');
  const { body: cand } = await api.post(`/api/projects/${p.id}/apply`).set(aluno.h).send({ mensagem: 'Oi' }).expect(200);

  await api.post(`/api/projects/${p.id}/close`).set(outro.h).expect(403);
  await api.put(`/api/applications/${cand.id}`).set(outro.h).send({ status: 'ACEITA' }).expect(403);
  await api.post(`/api/projects/${p.id}/close`).set(dono.h).expect(200);

  assert.equal((await Application.findByPk(cand.id)).status, 'NAO_AVALIADA_ENCERRADA');
  assert.ok(await AuditLog.findOne({ where: { action: 'CLOSE_PROJECT' } }));
});

test('T07 – remoção: sem motivo recebe erro; com motivo registra e libera vaga', async () => {
  const doc = await novoUsuario('docente');
  const { body: p } = await novoProjeto(doc.h, { vagas_totais: 1 }).expect(200);
  const aluno = await novoUsuario('discente');
  const { body: cand } = await api.post(`/api/projects/${p.id}/apply`).set(aluno.h).send({ mensagem: 'Oi' }).expect(200);
  await api.put(`/api/applications/${cand.id}`).set(doc.h).send({ status: 'ACEITA' }).expect(200);

  await api.put(`/api/applications/${cand.id}`).set(doc.h).send({ status: 'REMOVIDO' }).expect(400);
  await api.put(`/api/applications/${cand.id}`).set(doc.h).send({ status: 'REMOVIDO', reason: 'Falta de participação' }).expect(200);

  const app2 = await Application.findByPk(cand.id);
  assert.equal(app2.removal_reason, 'Falta de participação');
  assert.equal((await Project.findByPk(p.id)).vagas_ocupadas, 0);
});

test('T08 – perfil e links: URL inválida rejeitada; perfil válido persiste', async () => {
  const aluno = await novoUsuario('discente', false);
  await api.put('/api/profile').set(aluno.h).send({ link_github: 'github.com/sem-protocolo' }).expect(400);
  await api.put('/api/profile').set(aluno.h).send({ link_github: 'javascript:alert(1)' }).expect(400);
  const { body } = await api.put('/api/profile').set(aluno.h).send({ curso: 'SI', link_github: 'https://github.com/aluno', user_id: 999 }).expect(200);
  assert.equal(body.link_github, 'https://github.com/aluno');
  assert.equal(body.user_id, aluno.id);
});

test('Mural: só o docente dono publica', async () => {
  const dono = await novoUsuario('docente');
  const outro = await novoUsuario('docente');
  const { body: p } = await novoProjeto(dono.h).expect(200);
  await api.post(`/api/projects/${p.id}/mural`).set(outro.h).send({ content: 'Aviso' }).expect(403);
  await api.post(`/api/projects/${p.id}/mural`).set(dono.h).send({ content: 'Aviso' }).expect(200);
});


test('Listagens, busca sem diferenciar maiúsculas, readiness e CORS', async () => {
  const docente = await novoUsuario('docente');
  const aluno = await novoUsuario('discente');
  const { body: projeto } = await novoProjeto(docente.h).expect(200);
  await api.get('/api/ready').expect(200);
  const listagem = await api.get('/api/projects').set(docente.h).expect(200);
  assert.ok(listagem.body.some((p) => p.id === projeto.id));
  const busca = await api.get('/api/users/search?nome=DISCENTE').set(docente.h).expect(200);
  assert.ok(busca.body.some((u) => u.id === aluno.id));
  const allowed = await api.options('/api/projects').set('Origin', 'https://conecta-pesquisa.vercel.app').set('Access-Control-Request-Method', 'POST').expect(204);
  assert.equal(allowed.headers['access-control-allow-origin'], 'https://conecta-pesquisa.vercel.app');
  const denied = await api.options('/api/projects').set('Origin', 'https://outro.example').set('Access-Control-Request-Method', 'POST').expect(204);
  assert.equal(denied.headers['access-control-allow-origin'], undefined);
  if (sequelize.getDialect() === 'postgres') {
    const [rows] = await sequelize.query('SELECT * FROM conecta.sp_list_open_projects()');
    assert.ok(rows.some((p) => p.id === projeto.id));
    const [rls] = await sequelize.query("SELECT relrowsecurity FROM pg_class WHERE oid = 'conecta.users'::regclass");
    assert.equal(rls[0].relrowsecurity, true);
    const [access] = await sequelize.query("SELECT EXISTS (SELECT FROM pg_namespace n, aclexplode(n.nspacl) acl WHERE n.nspname = 'conecta' AND acl.grantee = 0 AND acl.privilege_type = 'USAGE') AS allowed");
    assert.equal(access[0].allowed, false);
  }
});
