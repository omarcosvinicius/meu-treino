// Regras do app "Meu Treino" (sem nada de tela).
// Testadas em testes/teste_logica.mjs  ->  node --test testes/

export const VERSAO = 1;
export const TREINOS_IDS = ['A', 'B', 'C'];
export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho',
  'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

// ---------- Campos da avaliação física ----------
export const CAMPOS_BASICOS = [
  { chave: 'peso', rotulo: 'Peso', unidade: 'kg' },
  { chave: 'altura', rotulo: 'Altura', unidade: 'cm' },
];
export const DOBRAS = [
  { chave: 'subescapular', rotulo: 'Subescapular', unidade: 'mm' },
  { chave: 'tricipital', rotulo: 'Tricipital', unidade: 'mm' },
  { chave: 'abdominal', rotulo: 'Abdominal', unidade: 'mm' },
  { chave: 'suprailiaca', rotulo: 'Supra-ilíaca', unidade: 'mm' },
];
export const CAMPOS_PERIMETRIA = [
  { chave: 'bicepsDireito', rotulo: 'Bíceps direito', unidade: 'cm' },
  { chave: 'bicepsEsquerdo', rotulo: 'Bíceps esquerdo', unidade: 'cm' },
  { chave: 'torax', rotulo: 'Tórax', unidade: 'cm' },
  { chave: 'cintura', rotulo: 'Cintura', unidade: 'cm' },
  { chave: 'abdomen', rotulo: 'Abdômen', unidade: 'cm' },
  { chave: 'quadril', rotulo: 'Quadril', unidade: 'cm' },
  { chave: 'coxaDireita', rotulo: 'Coxa direita', unidade: 'cm' },
  { chave: 'coxaEsquerda', rotulo: 'Coxa esquerda', unidade: 'cm' },
  { chave: 'panturrilhaDireita', rotulo: 'Panturrilha direita', unidade: 'cm' },
  { chave: 'panturrilhaEsquerda', rotulo: 'Panturrilha esquerda', unidade: 'cm' },
];
const CAMPO_PERC = { chave: 'percGordura', rotulo: '% Gordura', unidade: '%' };

// Campos numéricos guardados em cada avaliação.
export const CAMPOS_NUMERICOS = [...CAMPOS_BASICOS, ...DOBRAS, CAMPO_PERC, ...CAMPOS_PERIMETRIA]
  .map(c => c.chave);

// Linhas da tela de comparação (inclui os campos calculados).
const COMP = 'Composição corporal';
const PERI = 'Perimetria';
export const LINHAS_COMPARACAO = [
  ...CAMPOS_BASICOS.map(c => ({ ...c, secao: COMP })),
  ...DOBRAS.map(c => ({ ...c, secao: COMP })),
  { chave: 'somaDobras', rotulo: 'Soma das dobras', unidade: 'mm', secao: COMP, calculado: true },
  { ...CAMPO_PERC, secao: COMP },
  { chave: 'pesoGordo', rotulo: 'Peso gordo', unidade: 'kg', secao: COMP, calculado: true },
  { chave: 'massaMagra', rotulo: 'Massa magra', unidade: 'kg', secao: COMP, calculado: true },
  ...CAMPOS_PERIMETRIA.map(c => ({ ...c, secao: PERI })),
];

// ---------- Utilidades ----------
export function gerarId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function arredondar(v, casas = 1) {
  const f = 10 ** casas;
  return Math.round(v * f) / f;
}

// Aceita "12,5" ou "12.5". Vazio ou inválido -> null.
export function parseNumero(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (v == null) return null;
  const t = String(v).trim().replace(/\s/g, '').replace(',', '.');
  if (t === '' || !/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

// Para exibir: 12.5 -> "12,5"
export function formatarNumero(v) {
  if (v == null) return '';
  return v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

// Para preencher um campo de formulário: 12.5 -> "12,5"; null -> ""
export function paraCampo(v) {
  return v == null ? '' : String(v).replace('.', ',');
}

const pad = n => String(n).padStart(2, '0');

// Data local (não usa UTC, para não "voltar um dia" à noite).
export function dataISO(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function dataValida(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [a, m, d] = s.split('-').map(Number);
  const dt = new Date(a, m - 1, d);
  return dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function dataBR(s) {
  const [a, m, d] = s.split('-');
  return `${d}/${m}/${a}`;
}

// ---------- Estado ----------
export function estadoInicial() {
  return {
    versao: VERSAO,
    treinos: TREINOS_IDS.map(id => ({ id, foco: '', exercicios: [] })),
    registros: {},   // { "2026-12-08": "A" }
    avaliacoes: [],
  };
}

// Valida e limpa dados vindos do aparelho ou de um backup.
export function normalizarEstado(obj) {
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.treinos)) {
    throw new Error('Arquivo de backup inválido.');
  }
  const novo = estadoInicial();
  for (const t of novo.treinos) {
    const orig = obj.treinos.find(x => x && x.id === t.id);
    if (!orig) continue;
    t.foco = String(orig.foco ?? '').trim();
    for (const ex of Array.isArray(orig.exercicios) ? orig.exercicios : []) {
      try {
        const id = typeof ex?.id === 'string' && ex.id ? ex.id : gerarId();
        t.exercicios.push({ id, ...limparExercicio(ex) });
      } catch { /* exercício sem nome: ignorado */ }
    }
  }
  const registros = obj.registros && typeof obj.registros === 'object' ? obj.registros : {};
  for (const [data, t] of Object.entries(registros)) {
    if (dataValida(data) && TREINOS_IDS.includes(t)) novo.registros[data] = t;
  }
  for (const av of Array.isArray(obj.avaliacoes) ? obj.avaliacoes : []) {
    try {
      const id = typeof av?.id === 'string' && av.id ? av.id : undefined;
      salvarAvaliacao(novo, { ...av, id });
    } catch { /* avaliação sem data: ignorada */ }
  }
  return novo;
}

// ---------- Treinos e exercícios ----------
export function acharTreino(estado, id) {
  const t = estado.treinos.find(x => x.id === id);
  if (!t) throw new Error(`Treino ${id} não existe.`);
  return t;
}

export function definirFoco(estado, treinoId, foco) {
  acharTreino(estado, treinoId).foco = String(foco ?? '').trim();
}

function texto(v) {
  return String(v ?? '').trim();
}

function limparExercicio(d = {}) {
  const nome = texto(d.nome);
  if (!nome) throw new Error('Informe o nome do exercício.');
  return {
    nome,
    series: texto(d.series),
    repeticoes: texto(d.repeticoes),
    carga: texto(d.carga),
    obs: texto(d.obs),
  };
}

function indiceExercicio(treino, exId) {
  const i = treino.exercicios.findIndex(e => e.id === exId);
  if (i < 0) throw new Error('Exercício não encontrado.');
  return i;
}

export function adicionarExercicio(estado, treinoId, dados) {
  const t = acharTreino(estado, treinoId);
  const ex = { id: gerarId(), ...limparExercicio(dados) };
  t.exercicios.push(ex);
  return ex;
}

export function editarExercicio(estado, treinoId, exId, dados) {
  const t = acharTreino(estado, treinoId);
  const i = indiceExercicio(t, exId);
  t.exercicios[i] = { id: exId, ...limparExercicio(dados) };
  return t.exercicios[i];
}

export function removerExercicio(estado, treinoId, exId) {
  const t = acharTreino(estado, treinoId);
  t.exercicios.splice(indiceExercicio(t, exId), 1);
}

// delta = -1 (sobe) ou +1 (desce). Devolve false se não dá para mover.
export function moverExercicio(estado, treinoId, exId, delta) {
  const t = acharTreino(estado, treinoId);
  const i = indiceExercicio(t, exId);
  const j = i + delta;
  if (j < 0 || j >= t.exercicios.length) return false;
  [t.exercicios[i], t.exercicios[j]] = [t.exercicios[j], t.exercicios[i]];
  return true;
}

export function descricaoSeries(ex) {
  const partes = [];
  if (ex.series && ex.repeticoes) partes.push(`${ex.series} × ${ex.repeticoes}`);
  else if (ex.series) partes.push(`${ex.series} séries`);
  else if (ex.repeticoes) partes.push(`${ex.repeticoes} repetições`);
  if (ex.carga) partes.push(`Carga: ${ex.carga}`);
  return partes.join(' · ');
}

// ---------- Calendário ----------
export function marcarDia(estado, data, treinoId) {
  if (!dataValida(data)) throw new Error('Data inválida.');
  if (treinoId == null || treinoId === '') {
    delete estado.registros[data];
    return;
  }
  if (!TREINOS_IDS.includes(treinoId)) throw new Error(`Treino ${treinoId} não existe.`);
  estado.registros[data] = treinoId;
}

// mes = 1..12. Começa no domingo; null = espaço vazio antes do dia 1.
export function gradeDoMes(ano, mes) {
  const primeiroDiaSemana = new Date(ano, mes - 1, 1).getDay();
  const totalDias = new Date(ano, mes, 0).getDate();
  const grade = Array(primeiroDiaSemana).fill(null);
  for (let d = 1; d <= totalDias; d++) grade.push({ dia: d, data: `${ano}-${pad(mes)}-${pad(d)}` });
  return grade;
}

export function mudarMes(ano, mes, delta) {
  const d = new Date(ano, mes - 1 + delta, 1);
  return { ano: d.getFullYear(), mes: d.getMonth() + 1 };
}

export function resumoMes(estado, ano, mes) {
  const prefixo = `${ano}-${pad(mes)}-`;
  const r = { A: 0, B: 0, C: 0, total: 0 };
  for (const [data, t] of Object.entries(estado.registros)) {
    if (data.startsWith(prefixo) && t in r) {
      r[t]++;
      r.total++;
    }
  }
  return r;
}

// ---------- Avaliação física ----------
// % de gordura pelo protocolo de Faulkner (4 dobras):
//   %G = soma das dobras × 0,153 + 5,783
// Se a avaliação já tiver um % digitado (o da academia), ele vale.
export function calcularComposicao(av = {}) {
  const valores = DOBRAS.map(c => av[c.chave]);
  const completas = valores.every(v => typeof v === 'number');
  const soma = completas ? valores.reduce((a, b) => a + b, 0) : null;
  const somaDobras = soma == null ? null : arredondar(soma, 1);
  const percFaulkner = soma == null ? null : arredondar(soma * 0.153 + 5.783, 1);
  const percGordura = typeof av.percGordura === 'number' ? av.percGordura : percFaulkner;
  const temPeso = typeof av.peso === 'number';
  const pesoGordoExato = temPeso && percGordura != null ? av.peso * percGordura / 100 : null;
  return {
    somaDobras,
    percFaulkner,
    percGordura,
    pesoGordo: pesoGordoExato == null ? null : arredondar(pesoGordoExato, 1),
    massaMagra: pesoGordoExato == null ? null : arredondar(av.peso - pesoGordoExato, 1),
  };
}

export function salvarAvaliacao(estado, dados) {
  const data = texto(dados.data);
  if (!dataValida(data)) throw new Error('Informe a data da avaliação.');
  const av = { id: dados.id || gerarId(), data };
  for (const chave of CAMPOS_NUMERICOS) {
    const v = parseNumero(dados[chave]);
    if (v !== null) av[chave] = v;
  }
  av.obs = texto(dados.obs);
  const i = estado.avaliacoes.findIndex(a => a.id === av.id);
  if (i >= 0) estado.avaliacoes[i] = av;
  else estado.avaliacoes.push(av);
  return av;
}

export function removerAvaliacao(estado, id) {
  estado.avaliacoes = estado.avaliacoes.filter(a => a.id !== id);
}

// Mais recente primeiro.
export function avaliacoesOrdenadas(estado) {
  return [...estado.avaliacoes].sort((a, b) => b.data.localeCompare(a.data));
}

export function avaliacaoAnterior(estado, id) {
  const lista = avaliacoesOrdenadas(estado);
  const i = lista.findIndex(a => a.id === id);
  return i >= 0 ? lista[i + 1] ?? null : null;
}

export function linhasComparacao(atual, anterior) {
  const va = { ...atual, ...calcularComposicao(atual) };
  const vb = anterior ? { ...anterior, ...calcularComposicao(anterior) } : null;
  return LINHAS_COMPARACAO.map(l => {
    const a = va[l.chave] ?? null;
    const b = vb ? vb[l.chave] ?? null : null;
    return { ...l, atual: a, anterior: b, diferenca: a != null && b != null ? arredondar(a - b, 2) : null };
  });
}
