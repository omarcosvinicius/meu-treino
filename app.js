// Telas do app "Meu Treino". As regras ficam em logica.js.
import * as L from './logica.js';

const CHAVE = 'meu-treino-dados';
const ABAS = { treinos: 'Treinos', calendario: 'Calendário', avaliacoes: 'Avaliações', dados: 'Backup' };

const hoje = new Date();
const ui = { aba: 'treinos', treino: 'A', ano: hoje.getFullYear(), mes: hoje.getMonth() + 1, avaliacao: null };
let estado = carregar();

// ---------- Guardar no aparelho ----------
function carregar() {
  const texto = localStorage.getItem(CHAVE);
  if (!texto) return L.estadoInicial();
  try {
    return L.normalizarEstado(JSON.parse(texto));
  } catch {
    localStorage.setItem(CHAVE + '-copia-com-erro', texto);
    return L.estadoInicial();
  }
}

function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
  } catch {
    alert('Não foi possível salvar no aparelho. Faça um backup agora.');
  }
}

if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});

// ---------- Ajudantes ----------
const $ = sel => document.querySelector(sel);
const esc = s => String(s ?? '').replace(/[&<>"']/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v, unidade = '') => (v == null ? '—' : `${L.formatarNumero(v)}${unidade ? ' ' + unidade : ''}`);
const fmtDif = d => (d == null ? '—' : d === 0 ? '0' : (d > 0 ? '+' : '−') + L.formatarNumero(Math.abs(d)));

function abrirModal(html) {
  const m = $('#modal');
  m.innerHTML = `<div class="folha" role="dialog" aria-modal="true">${html}</div>`;
  m.hidden = false;
  document.body.classList.add('com-modal');
}

function fecharModal() {
  const m = $('#modal');
  m.hidden = true;
  m.innerHTML = '';
  document.body.classList.remove('com-modal');
}

// ---------- Desenho das telas ----------
function render() {
  $('#titulo').textContent = ABAS[ui.aba];
  document.querySelectorAll('#abas button').forEach(b => b.classList.toggle('ativa', b.dataset.aba === ui.aba));
  let html;
  if (ui.aba === 'treinos') html = telaTreinos();
  else if (ui.aba === 'calendario') html = telaCalendario();
  else if (ui.aba === 'avaliacoes') html = ui.avaliacao ? telaAvaliacao() : telaAvaliacoes();
  else html = telaDados();
  $('#conteudo').innerHTML = html;
}

function trocarAba(aba) {
  if (!ABAS[aba]) return;
  ui.aba = aba;
  ui.avaliacao = null;
  history.replaceState(null, '', '#' + aba);
  render();
  window.scrollTo(0, 0);
}

// --- Treinos ---
function telaTreinos() {
  const t = L.acharTreino(estado, ui.treino);
  const ultimo = t.exercicios.length - 1;
  const itens = t.exercicios.map((ex, i) => `
    <li class="cartao exercicio t${t.id}">
      <div class="ex-topo">
        <span class="ex-num">${i + 1}</span>
        <div class="ex-info">
          <strong>${esc(ex.nome)}</strong>
          ${L.descricaoSeries(ex) ? `<span class="ex-meta">${esc(L.descricaoSeries(ex))}</span>` : ''}
          ${ex.obs ? `<p class="ex-obs">${esc(ex.obs)}</p>` : ''}
        </div>
      </div>
      <div class="ex-acoes">
        <button data-acao="subir" data-id="${ex.id}" ${i === 0 ? 'disabled' : ''} aria-label="Mover para cima">↑</button>
        <button data-acao="descer" data-id="${ex.id}" ${i === ultimo ? 'disabled' : ''} aria-label="Mover para baixo">↓</button>
        <button data-acao="editar-exercicio" data-id="${ex.id}">Editar</button>
      </div>
    </li>`).join('');

  return `
    <div class="segmentos">
      ${L.TREINOS_IDS.map(id => `<button class="seg t${id}${id === ui.treino ? ' ativo' : ''}" data-acao="escolher-treino" data-id="${id}">Treino ${id}</button>`).join('')}
    </div>
    <label class="cartao foco">
      <span>Foco do treino ${t.id}</span>
      <input id="foco" value="${esc(t.foco)}" placeholder="Ex.: Peito, ombro e tríceps" maxlength="80">
    </label>
    ${itens
      ? `<ol class="lista">${itens}</ol>`
      : `<p class="vazio">Nenhum exercício no Treino ${t.id}.<br>Toque em “Adicionar exercício”.</p>`}
    <button class="botao principal" data-acao="novo-exercicio">+ Adicionar exercício</button>`;
}

function formExercicio(ex) {
  abrirModal(`
    <h2>${ex ? 'Editar exercício' : 'Novo exercício'} · Treino ${ui.treino}</h2>
    <form id="form-ex">
      <label>Exercício<input name="nome" value="${esc(ex?.nome)}" placeholder="Ex.: Supino reto" autocomplete="off"></label>
      <div class="duas">
        <label>Séries<input name="series" inputmode="numeric" value="${esc(ex?.series)}" placeholder="4" autocomplete="off"></label>
        <label>Repetições<input name="repeticoes" value="${esc(ex?.repeticoes)}" placeholder="10 ou 8-12" autocomplete="off"></label>
      </div>
      <label>Carga <small>(opcional)</small><input name="carga" value="${esc(ex?.carga)}" placeholder="Ex.: 20 kg" autocomplete="off"></label>
      <label>Observação<textarea name="obs" rows="3" placeholder="Ex.: descer devagar, banco na posição 3">${esc(ex?.obs)}</textarea></label>
      <div class="botoes">
        ${ex ? `<button type="button" class="botao perigo" data-acao="excluir-exercicio" data-id="${ex.id}">Excluir</button>` : ''}
        <button type="button" class="botao" data-acao="fechar-modal">Cancelar</button>
        <button type="submit" class="botao principal">Salvar</button>
      </div>
    </form>`);

  const form = $('#form-ex');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(form));
    try {
      if (ex) L.editarExercicio(estado, ui.treino, ex.id, dados);
      else L.adicionarExercicio(estado, ui.treino, dados);
      salvar();
      fecharModal();
      render();
    } catch (err) {
      alert(err.message);
    }
  });
}

// --- Calendário ---
function telaCalendario() {
  const hojeISO = L.dataISO(new Date());
  const r = L.resumoMes(estado, ui.ano, ui.mes);
  const celulas = L.gradeDoMes(ui.ano, ui.mes).map(c => {
    if (!c) return '<span class="dia vazio"></span>';
    const t = estado.registros[c.data];
    const classes = ['dia', c.data === hojeISO ? 'hoje' : '', t ? `feito t${t}` : ''].join(' ').trim();
    return `<button class="${classes}" data-acao="dia" data-data="${c.data}"><span>${c.dia}</span>${t ? `<b>${t}</b>` : ''}</button>`;
  }).join('');

  return `
    <div class="mes-nav">
      <button data-acao="mes" data-delta="-1" aria-label="Mês anterior">‹</button>
      <strong>${L.MESES[ui.mes - 1]} ${ui.ano}</strong>
      <button data-acao="mes" data-delta="1" aria-label="Próximo mês">›</button>
    </div>
    <div class="semana">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => `<span>${d}</span>`).join('')}</div>
    <div class="grade">${celulas}</div>
    <div class="cartao resumo">
      ${L.TREINOS_IDS.map(id => `<div class="t${id}"><span class="bolinha">${id}</span> ${r[id]}×</div>`).join('')}
      <div class="total"><strong>${r.total}</strong> treino${r.total === 1 ? '' : 's'} no mês</div>
    </div>
    <p class="dica">Toque num dia para marcar o treino feito.</p>`;
}

function escolherTreinoDoDia(data) {
  const atual = estado.registros[data];
  const botoes = L.TREINOS_IDS.map(id => {
    const foco = L.acharTreino(estado, id).foco;
    return `<button class="botao grande t${id}${atual === id ? ' marcado' : ''}" data-acao="marcar" data-data="${data}" data-id="${id}">
      Treino ${id}${foco ? `<small>${esc(foco)}</small>` : ''}</button>`;
  }).join('');
  abrirModal(`
    <h2>Treino de ${L.dataBR(data)}</h2>
    <div class="escolha">${botoes}</div>
    <div class="botoes">
      ${atual ? `<button class="botao perigo" data-acao="marcar" data-data="${data}" data-id="">Desmarcar</button>` : ''}
      <button class="botao" data-acao="fechar-modal">Cancelar</button>
    </div>`);
}

// --- Avaliações ---
function telaAvaliacoes() {
  const itens = L.avaliacoesOrdenadas(estado).map(av => {
    const c = L.calcularComposicao(av);
    return `<li><button class="cartao avaliacao" data-acao="abrir-avaliacao" data-id="${av.id}">
      <strong>${L.dataBR(av.data)}</strong>
      <span>Peso ${fmt(av.peso, 'kg')} · Gordura ${fmt(c.percGordura, '%')} · Massa magra ${fmt(c.massaMagra, 'kg')}</span>
    </button></li>`;
  }).join('');
  return `
    <button class="botao principal" data-acao="nova-avaliacao">+ Nova avaliação</button>
    ${itens ? `<ul class="lista">${itens}</ul>` : '<p class="vazio">Nenhuma avaliação registrada.</p>'}`;
}

function telaAvaliacao() {
  const av = estado.avaliacoes.find(a => a.id === ui.avaliacao);
  if (!av) {
    ui.avaliacao = null;
    return telaAvaliacoes();
  }
  const ant = L.avaliacaoAnterior(estado, av.id);
  let html = '';
  let secao = '';
  for (const l of L.linhasComparacao(av, ant)) {
    if (l.secao !== secao) {
      if (secao) html += '</tbody></table>';
      secao = l.secao;
      html += `<h3>${secao}</h3><table class="comparacao"><thead><tr><th></th><th>Atual</th>${ant ? '<th>Anterior</th><th>Dif.</th>' : ''}</tr></thead><tbody>`;
    }
    html += `<tr><td>${l.rotulo}${l.calculado ? ' <small>(calc.)</small>' : ''}</td><td>${fmt(l.atual, l.unidade)}</td>${
      ant ? `<td>${fmt(l.anterior, l.unidade)}</td><td>${fmtDif(l.diferenca)}</td>` : ''}</tr>`;
  }
  html += '</tbody></table>';

  return `
    <button class="voltar" data-acao="voltar">‹ Avaliações</button>
    <h2 class="data-av">Avaliação de ${L.dataBR(av.data)}</h2>
    <p class="dica">${ant ? `Comparando com a de ${L.dataBR(ant.data)}.` : 'Primeira avaliação: ainda não há com o que comparar.'}</p>
    ${html}
    ${av.obs ? `<h3>Observações</h3><p class="cartao obs">${esc(av.obs)}</p>` : ''}
    <div class="botoes">
      <button class="botao perigo" data-acao="excluir-avaliacao" data-id="${av.id}">Excluir</button>
      <button class="botao principal" data-acao="editar-avaliacao" data-id="${av.id}">Editar</button>
    </div>`;
}

function formAvaliacao(av) {
  const campo = c => `<label>${c.rotulo} <small>${c.unidade}</small>
    <input name="${c.chave}" inputmode="decimal" autocomplete="off" value="${esc(L.paraCampo(av?.[c.chave]))}"></label>`;

  abrirModal(`
    <h2>${av ? 'Editar' : 'Nova'} avaliação</h2>
    <form id="form-av" novalidate>
      <label>Data<input type="date" name="data" value="${esc(av?.data ?? L.dataISO(new Date()))}"></label>
      <h3>Composição corporal</h3>
      <div class="duas">${L.CAMPOS_BASICOS.map(campo).join('')}</div>
      <h4>Dobras cutâneas</h4>
      <div class="duas">${L.DOBRAS.map(campo).join('')}</div>
      <div class="cartao calculados">
        <div><span>Soma das dobras</span><strong id="c-soma">—</strong></div>
        <label>% Gordura<input name="percGordura" id="c-perc" inputmode="decimal" autocomplete="off" value="${esc(L.paraCampo(av?.percGordura))}"></label>
        <div><span>Peso gordo</span><strong id="c-pg">—</strong></div>
        <div><span>Massa magra</span><strong id="c-mm">—</strong></div>
      </div>
      <p class="dica">O % de gordura é calculado pelo protocolo de Faulkner (4 dobras).
        Se a avaliação da academia trouxer outro valor, digite por cima.</p>
      <h3>Perimetria</h3>
      <div class="duas">${L.CAMPOS_PERIMETRIA.map(campo).join('')}</div>
      <label>Observações<textarea name="obs" rows="3">${esc(av?.obs)}</textarea></label>
      <div class="botoes">
        <button type="button" class="botao" data-acao="fechar-modal">Cancelar</button>
        <button type="submit" class="botao principal">Salvar</button>
      </div>
    </form>`);

  const form = $('#form-av');
  const perc = $('#c-perc');
  const numeros = () => {
    const d = Object.fromEntries(new FormData(form));
    const n = {};
    for (const k of L.CAMPOS_NUMERICOS) n[k] = L.parseNumero(d[k]);
    return n;
  };
  // "manual" = o % foi digitado (ex.: valor da academia) e não deve ser recalculado.
  let manual = false;
  if (av?.percGordura != null) {
    manual = av.percGordura !== L.calcularComposicao({ ...av, percGordura: null }).percFaulkner;
  }

  function atualizar() {
    const n = numeros();
    if (!manual) perc.value = L.paraCampo(L.calcularComposicao({ ...n, percGordura: null }).percFaulkner);
    const c = L.calcularComposicao({ ...n, percGordura: L.parseNumero(perc.value) });
    $('#c-soma').textContent = fmt(c.somaDobras, 'mm');
    $('#c-pg').textContent = fmt(c.pesoGordo, 'kg');
    $('#c-mm').textContent = fmt(c.massaMagra, 'kg');
  }

  form.addEventListener('input', e => {
    if (e.target === perc) manual = perc.value.trim() !== '';
    atualizar();
  });
  atualizar();

  form.addEventListener('submit', e => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(form));
    const todos = [...L.CAMPOS_BASICOS, ...L.DOBRAS, { chave: 'percGordura', rotulo: '% Gordura' }, ...L.CAMPOS_PERIMETRIA];
    const errado = todos.find(c => String(dados[c.chave] ?? '').trim() !== '' && L.parseNumero(dados[c.chave]) === null);
    if (errado) {
      alert(`Valor inválido em "${errado.rotulo}". Use só números (ex.: 12,5).`);
      return;
    }
    try {
      const salva = L.salvarAvaliacao(estado, { ...dados, id: av?.id });
      salvar();
      fecharModal();
      ui.avaliacao = salva.id;
      render();
      window.scrollTo(0, 0);
    } catch (err) {
      alert(err.message);
    }
  });
}

// --- Backup ---
function telaDados() {
  const exercicios = estado.treinos.reduce((s, t) => s + t.exercicios.length, 0);
  const dias = Object.keys(estado.registros).length;
  return `
    <div class="cartao">
      <p>Os dados ficam guardados <strong>só neste aparelho</strong>. Faça um backup de vez em quando,
        e sempre antes de trocar de celular ou limpar os dados do Safari.</p>
      <p class="dica">Hoje: ${exercicios} exercícios, ${dias} dias marcados, ${estado.avaliacoes.length} avaliações.</p>
    </div>
    <button class="botao principal" data-acao="exportar">Exportar backup</button>
    <label class="botao">Importar backup<input type="file" id="importar" accept="application/json,.json" hidden></label>`;
}

async function exportar() {
  const nome = `meu-treino-backup-${L.dataISO(new Date())}.json`;
  const arquivo = new File([JSON.stringify(estado, null, 2)], nome, { type: 'application/json' });
  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: 'Backup Meu Treino' });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(arquivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function importar(input) {
  const arquivo = input.files[0];
  input.value = '';
  if (!arquivo) return;
  try {
    const novo = L.normalizarEstado(JSON.parse(await arquivo.text()));
    if (!confirm('Importar este backup? Os dados atuais deste aparelho serão substituídos.')) return;
    estado = novo;
    salvar();
    render();
    alert('Backup importado.');
  } catch (err) {
    alert('Não foi possível ler o arquivo: ' + err.message);
  }
}

// ---------- Eventos ----------
document.addEventListener('click', e => {
  if (e.target.id === 'modal') {
    fecharModal();
    return;
  }
  const alvo = e.target.closest('[data-acao], #abas button[data-aba]');
  if (!alvo) return;
  if (alvo.dataset.aba) {
    trocarAba(alvo.dataset.aba);
    return;
  }
  const { acao, id, data, delta } = alvo.dataset;
  switch (acao) {
    case 'escolher-treino': ui.treino = id; render(); break;
    case 'novo-exercicio': formExercicio(null); break;
    case 'editar-exercicio':
      formExercicio(L.acharTreino(estado, ui.treino).exercicios.find(x => x.id === id));
      break;
    case 'excluir-exercicio':
      if (confirm('Excluir este exercício?')) {
        L.removerExercicio(estado, ui.treino, id);
        salvar(); fecharModal(); render();
      }
      break;
    case 'subir':
    case 'descer':
      L.moverExercicio(estado, ui.treino, id, acao === 'subir' ? -1 : 1);
      salvar(); render();
      break;
    case 'mes': Object.assign(ui, L.mudarMes(ui.ano, ui.mes, Number(delta))); render(); break;
    case 'dia': escolherTreinoDoDia(data); break;
    case 'marcar': L.marcarDia(estado, data, id || null); salvar(); fecharModal(); render(); break;
    case 'nova-avaliacao': formAvaliacao(null); break;
    case 'abrir-avaliacao': ui.avaliacao = id; render(); window.scrollTo(0, 0); break;
    case 'voltar': ui.avaliacao = null; render(); break;
    case 'editar-avaliacao': formAvaliacao(estado.avaliacoes.find(a => a.id === id)); break;
    case 'excluir-avaliacao':
      if (confirm('Excluir esta avaliação?')) {
        L.removerAvaliacao(estado, id);
        ui.avaliacao = null;
        salvar(); render();
      }
      break;
    case 'exportar': exportar(); break;
    case 'fechar-modal': fecharModal(); break;
  }
});

document.addEventListener('change', e => {
  if (e.target.id === 'foco') {
    L.definirFoco(estado, ui.treino, e.target.value);
    salvar();
  }
  if (e.target.id === 'importar') importar(e.target);
});

// ---------- Início ----------
const abaInicial = location.hash.slice(1);
if (ABAS[abaInicial]) ui.aba = abaInicial;
render();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
