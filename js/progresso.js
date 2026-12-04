// Progresso salvo no navegador (localStorage). Nada sai do seu aparelho.
import { hoje, somarDias, diasEntre } from './datas.js';
import * as srs from './srs.js';

const CHAVE = 'alemao-diario-v1';

function padrao() {
  return {
    versao: 1,
    criadoEm: hoje(),
    dias: [],              // dias em que você estudou
    minutos: {},           // minutos de estudo por dia
    cards: {},             // estado de repetição espaçada por card
    exercicios: {},        // acertos por unidade: { u01: { t, c } }
    temas: {},             // acertos por tema gramatical
    historico: {},         // por exercício: { t, c, ult }
    erros: [],             // últimos erros (para a rotina diária revisar)
    licoes: [],            // lições concluídas
    nivel: 1,              // 1 = leve, 2 = normal, 3 = puxado
    unidadeAtual: 'u01',
    gramatica: {},         // próximo ponto de gramática por unidade
    textos: [],            // textos escritos e corrigidos
    escrita: {},           // erros de escrita por categoria
    noticiasLidas: [],
  };
}

function carregar() {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE));
    if (s && s.versao) return { ...padrao(), ...s };
  } catch {}
  return padrao();
}

export const E = carregar();

export function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch (e) { console.warn('Não foi possível salvar', e); }
}

export function substituirTudo(novo) {
  for (const k of Object.keys(E)) delete E[k];
  Object.assign(E, padrao(), novo);
  salvar();
}

// ---------- Dias e sequência ----------
export function marcarEstudo(minutos = 0) {
  const d = hoje();
  if (!E.dias.includes(d)) E.dias.push(d);
  E.minutos[d] = (E.minutos[d] || 0) + minutos;
  salvar();
}

export function estudouHoje() { return E.dias.includes(hoje()); }

export function sequencia() {
  const set = new Set(E.dias);
  let d = hoje();
  if (!set.has(d)) d = somarDias(d, -1); // a sequência continua viva até o fim de hoje
  let n = 0;
  while (set.has(d)) { n++; d = somarDias(d, -1); }
  return n;
}

export function maiorSequencia() {
  const dias = [...new Set(E.dias)].sort();
  let melhor = 0, atual = 0, ant = null;
  for (const d of dias) {
    atual = ant && diasEntre(ant, d) === 1 ? atual + 1 : 1;
    melhor = Math.max(melhor, atual); ant = d;
  }
  return melhor;
}

// ---------- Cards ----------
export function estadoCard(id) { return E.cards[id]; }

export function avaliarCard(id, q) {
  E.cards[id] = srs.revisar(E.cards[id], q);
  salvar();
  return E.cards[id];
}

export function introduzirCard(id) {
  if (!E.cards[id]) { E.cards[id] = srs.novoEstado(); salvar(); }
}

export function cardsVencidos(porId) {
  return Object.entries(E.cards)
    .filter(([id, st]) => porId.has(id) && srs.estaVencido(st))
    .sort((a, b) => a[1].due.localeCompare(b[1].due) || a[1].int - b[1].int)
    .map(([id]) => porId.get(id));
}

export function contagemCards(porId) {
  let vistos = 0, dominados = 0, vencidos = 0;
  for (const [id, st] of Object.entries(E.cards)) {
    if (!porId.has(id)) continue;
    vistos++;
    if (srs.dominado(st)) dominados++;
    if (srs.estaVencido(st)) vencidos++;
  }
  return { vistos, dominados, vencidos };
}

// ---------- Exercícios ----------
export function registrarExercicio(ex, certo, resposta) {
  const u = ex.unidade || 'extra';
  const st = (E.exercicios[u] ||= { t: 0, c: 0 });
  st.t++; if (certo) st.c++;
  if (ex.tema) { const t = (E.temas[ex.tema] ||= { t: 0, c: 0 }); t.t++; if (certo) t.c++; }
  if (ex.id) {
    const hst = (E.historico[ex.id] ||= { t: 0, c: 0 });
    hst.t++; if (certo) hst.c++; hst.ult = hoje(); hst.ultimoCerto = certo;
  }
  if (!certo) {
    E.erros.push({
      data: hoje(), id: ex.id || null, unidade: u, tipo: ex.tipo, tema: ex.tema || null,
      pedido: ex.pt || ex.pergunta || ex.de || '', esperado: ex.resposta || ex.de || '', resposta: resposta ?? '',
    });
    if (E.erros.length > 300) E.erros.splice(0, E.erros.length - 300);
  }
  salvar();
}

// Desfaz um erro quando você marca "eu estava certo".
export function corrigirUltimoErro(ex) {
  const u = ex.unidade || 'extra';
  if (E.exercicios[u]) E.exercicios[u].c++;
  if (ex.tema && E.temas[ex.tema]) E.temas[ex.tema].c++;
  if (ex.id && E.historico[ex.id]) { E.historico[ex.id].c++; E.historico[ex.id].ultimoCerto = true; }
  const i = E.erros.map(e => e.id).lastIndexOf(ex.id || null);
  if (i >= 0) E.erros.splice(i, 1);
  salvar();
}

export function errosFrequentes(n = 6) {
  return Object.entries(E.temas)
    .filter(([, s]) => s.t >= 2 && s.t - s.c > 0)
    .map(([tema, s]) => ({ tema, erros: s.t - s.c, total: s.t, taxa: (s.t - s.c) / s.t }))
    .sort((a, b) => b.taxa - a.taxa || b.erros - a.erros)
    .slice(0, n);
}

// ---------- Lições e nível ----------
export function registrarLicao(registro) {
  E.licoes.push(registro);
  if (E.licoes.length > 400) E.licoes.shift();
  // Ajusta a dificuldade pelas últimas 3 lições.
  const ult = E.licoes.slice(-3);
  const media = ult.reduce((s, l) => s + (l.acerto ?? 0), 0) / ult.length;
  const antes = E.nivel;
  if (ult.length >= 2 && media >= 0.85 && E.nivel < 3) E.nivel++;
  else if (ult.length >= 2 && media < 0.6 && E.nivel > 1) E.nivel--;
  salvar();
  return { antes, depois: E.nivel };
}

export function licaoDeHoje() { return E.licoes.filter(l => l.data === hoje()); }

export const NOMES_NIVEL = { 1: 'leve', 2: 'normal', 3: 'puxado' };
