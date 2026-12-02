/*
  Regras de negócio e validações do Conecta Pesquisa.

  Concentradas aqui para que a API valide tudo no servidor, e não apenas na
  interface (Plano de Gerenciamento da Qualidade, não conformidade NC02).
*/

// Campos que o docente pode enviar ao criar ou editar um projeto.
// Campos de controle (docente_id, status, vagas_ocupadas) nunca vêm do cliente.
export const PROJECT_FIELDS = [
  'titulo', 'descricao', 'objetivos', 'requisitos', 'tipo',
  'campus', 'carga_horaria', 'prazo_inscricao', 'vagas_totais'
];

// Campos que o discente pode alterar no próprio perfil.
export const PROFILE_FIELDS = [
  'curso', 'campus', 'periodo', 'telefone', 'habilidades', 'link_lattes', 'link_github'
];

export const pick = (obj = {}, fields = []) =>
  Object.fromEntries(fields.filter((f) => obj[f] !== undefined).map((f) => [f, obj[f]]));

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

// Converte 'AAAA-MM-DD' ou data ISO em Date; retorna null se inválida.
export const parseDate = (value) => {
  if (!value) return null;
  const text = String(value);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(`${text}T00:00:00`) : new Date(text);
  return Number.isNaN(d.getTime()) ? null : d;
};

// RN-02: o prazo de inscrição deve ser hoje ou uma data futura.
export const isFutureDeadline = (value) => {
  const d = parseDate(value);
  return d !== null && d >= startOfToday();
};

// RN-03: candidatura permitida até o fim do dia do prazo.
export const isWithinDeadline = (value, now = new Date()) => {
  const d = parseDate(value);
  if (!d) return true; // projeto sem prazo definido continua aceitando inscrições
  const end = new Date(d);
  end.setHours(23, 59, 59, 999);
  return now <= end;
};

// RN-08: links do perfil precisam ser URLs http ou https.
export const isValidUrl = (value) => {
  if (value === undefined || value === null || String(value).trim() === '') return true;
  try {
    const u = new URL(String(value).trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

const parseList = (value) => {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return String(value || '').split(',').map((s) => s.trim()).filter(Boolean);
  }
};

// RN-06: perfil mínimo para se candidatar (curso, período e ao menos uma habilidade).
export const missingProfileFields = (profile) => {
  const missing = [];
  if (!profile || !String(profile.curso || '').trim()) missing.push('curso');
  if (!profile || !String(profile.periodo || '').trim()) missing.push('período');
  if (!profile || parseList(profile.habilidades).length === 0) missing.push('habilidades');
  return missing;
};

/*
  Transições permitidas para uma candidatura (RQ04 e RN-15):
  - PENDENTE -> ACEITA ou RECUSADA;
  - ACEITA -> RECUSADA ou REMOVIDO, sempre com motivo registrado.
*/
const TRANSITIONS = {
  PENDENTE: ['ACEITA', 'RECUSADA'],
  ACEITA: ['RECUSADA', 'REMOVIDO']
};

export const canTransition = (from, to) => (TRANSITIONS[from] || []).includes(to);

export const requiresReason = (from, to) => from === 'ACEITA' && ['RECUSADA', 'REMOVIDO'].includes(to);
