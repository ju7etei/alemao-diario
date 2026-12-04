// Exercícios para montar frases: ordenar, lacuna, escolher, traduzir, transformar, ditado.
import { h, icone, teclas, embaralhar, campoTexto, seloCheck, seloX } from './ui.js';
import { botoesAudio, falar, parar } from './audio.js';
import * as P from './progresso.js';

// ---------- Correção ----------
const normalizar = (s) => (s || '').toLowerCase()
  .replace(/[’‘`´]/g, "'")
  .replace(/[.,!?;:"„“«»()–—]/g, ' ')
  .replace(/(^|\s)-|-(\s|$)/g, ' ')
  .replace(/\s+/g, ' ').trim();
const semAcentos = (s) => normalizar(s)
  .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
  .replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')
  .replace(/[áàâã]/g, 'a').replace(/[éê]/g, 'e').replace(/[íî]/g, 'i').replace(/[óôõ]/g, 'o').replace(/[ú]/g, 'u');

export function respostaPrincipal(ex) {
  return ex.tipo === 'lacuna' ? ex.frase.replace('___', ex.resposta) : (ex.resposta ?? ex.de);
}

export function avaliar(ex, resposta) {
  const corretas = [ex.resposta ?? ex.de, ...(ex.aceitas || [])].filter(Boolean);
  const n = normalizar(resposta);
  if (!n) return { status: 'errado' };
  if (corretas.some(c => normalizar(c) === n)) return { status: 'certo' };
  if (corretas.some(c => semAcentos(c) === semAcentos(resposta))) return { status: 'quase', nota: 'Certo, mas atenção aos sinais: ä, ö, ü e ß fazem parte da palavra.' };
  return { status: 'errado' };
}

// ---------- Exercícios gerados a partir dos cards ----------
export function ordenarDeCard(card) {
  return { id: 'auto-ord-' + card.id, tipo: 'ordenar', tema: 'verbo-2', unidade: card.unidade, pt: card.pt, de: card.de, auto: true };
}
export function ditadoDeCard(card) {
  return { id: 'auto-dit-' + card.id, tipo: 'ditado', tema: 'ditado', unidade: card.unidade, pt: card.pt, de: card.de, auto: true };
}
export const podeOrdenar = (card) => { const n = card.de.replace(/[–—].*$/, '').split(/\s+/).length; return n >= 3 && n <= 9 && !/[–—]/.test(card.de); };

// ---------- Renderização ----------
const NOMES = {
  ordenar: 'Monte a frase', lacuna: 'Complete a frase', escolher: 'Escolha a certa',
  traduzir: 'Traduza para o alemão', transformar: 'Transforme a frase', ditado: 'Ouça e escreva',
};

function cabecalho(ex) {
  return h('div', { class: 'enunciado' }, icone({ ordenar: 'frase', lacuna: 'frase', escolher: 'check', traduzir: 'troca', transformar: 'repetir', ditado: 'ouvido' }[ex.tipo] || 'frase', 16), NOMES[ex.tipo] || 'Exercício');
}

/**
 * Mostra um exercício dentro de `alvo`. Chama fim(certo) quando você clica em Continuar.
 */
export function mostrarExercicio(alvo, ex, fim, { nivel = 1 } = {}) {
  parar();
  const caixa = h('div', { class: 'exercicio' });
  const zonaFeedback = h('div');
  let respondido = false;
  let removerTeclas = null;

  const concluir = (certo) => { removerTeclas?.(); fim(certo); };

  function feedback(resultado, resposta) {
    respondido = true;
    const certo = resultado.status !== 'errado';
    P.registrarExercicio(ex, certo, resposta);
    const correta = respostaPrincipal(ex);
    const fb = h('div', { class: 'feedback ' + (certo ? 'certo' : 'errado') });
    fb.append(h('div', { class: 'cabeca' }, certo ? seloCheck() : seloX(),
      resultado.status === 'certo' ? ['Certo!', 'Isso!', 'Perfeito!', 'Sehr gut!'][Math.floor(Math.random() * 4)] : resultado.status === 'quase' ? 'Quase perfeito' : 'Não foi dessa vez'));
    if (resultado.nota) fb.append(h('div', { class: 'explic' }, resultado.nota));
    if (resultado.status !== 'certo' || ex.tipo === 'traduzir' || ex.tipo === 'ditado') {
      fb.append(h('div', { class: 'correta' }, h('span', { class: 'de' }, correta), botoesAudio(correta)));
    }
    if (!certo && ex.explicacao) fb.append(h('div', { class: 'explic' }, ex.explicacao));
    if (ex.pt && (ex.tipo === 'ditado' || ex.tipo === 'transformar')) fb.append(h('div', { class: 'explic' }, '“' + ex.pt + '”'));
    let certoFinal = certo;
    const acoes = h('div', { class: 'acoes' });
    const cont = h('button', { class: 'btn primario', type: 'button', onclick: () => concluir(certoFinal) }, 'Continuar', icone('seta', 18));
    acoes.append(cont);
    if (!certo && ['traduzir', 'transformar', 'ordenar'].includes(ex.tipo)) {
      const estava = h('button', { class: 'btn fantasma peq', type: 'button' }, 'Eu estava certo');
      estava.addEventListener('click', () => {
        P.corrigirUltimoErro(ex); certoFinal = true;
        estava.replaceWith(h('span', { class: 'pequeno sub' }, 'Ok, contei como certo.'));
      });
      acoes.append(estava);
    }
    fb.append(acoes);
    zonaFeedback.replaceChildren(fb);
    if (!certo) caixa.classList.add('tremer');
    setTimeout(() => fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
    if (certo) falar(correta);
    caixa.querySelectorAll('.btn.primario.bloco').forEach(b => b.remove());
    removerTeclas?.();
    removerTeclas = teclas({ Enter: () => concluir(certoFinal) });
    cont.focus({ preventScroll: true });
  }

  const corpo = ({ ordenar, lacuna, escolher, traduzir, transformar, ditado })[ex.tipo];
  if (!corpo) { fim(true); return; }
  caixa.append(cabecalho(ex));
  corpo(caixa, ex, feedback, () => respondido, nivel, (r) => { removerTeclas = r; });
  alvo.replaceChildren(caixa, zonaFeedback);
}

function botaoVerificar(acao) {
  return h('button', { class: 'btn primario bloco', type: 'button', onclick: acao }, 'Verificar');
}

// Ordenar palavras embaralhadas
const MINUSCULAS = /^(ich|du|er|es|wir|ihr|mir|dir|mein|meine|dein|deine|der|die|das|den|dem|ein|eine|einen|am|um|im|in|nach|zum|zur|mit|von|aus|heute|morgen|morgens|abends|mittags|jetzt|dann|deshalb|leider|vielleicht|natürlich|hier|dort|oft|immer|wie|was|wo|woher|wohin|wann|warum|wer|welche|können|kannst|haben|hast|habe|sprechen|sprichst|bist|ist|sind|seid|kommst|kommen|vielen|danke|bitte|gute|guten|schönes|schönen|jeden|jede|nicht|kein|keine|ja|nein|bis|auf|und|aber|oder|herzlich|hallo|freut|zwei|drei|zehn|viele)$/i;
function ordenar(caixa, ex, feedback, respondido, nivel, setTeclas) {
  const palavras = ex.de.replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean);
  // A primeira palavra vai para minúscula (para não entregar a resposta), menos substantivos e nomes.
  const pal = palavras.map((p, i) => ({ p: i === 0 && MINUSCULAS.test(p) ? p[0].toLowerCase() + p.slice(1) : p, i }));
  let ordem = embaralhar(pal);
  if (ordem.every((x, i) => x.i === i) && ordem.length > 1) ordem = [...ordem.slice(1), ordem[0]];
  const escolhidas = [];
  const linha = h('div', { class: 'resposta-linha' });
  const banco = h('div', { class: 'banco' });
  const verificar = botaoVerificar(() => {
    if (respondido() || !escolhidas.length) return;
    let frase = escolhidas.map(x => x.p).join(' ');
    frase = frase[0].toUpperCase() + frase.slice(1);
    feedback(avaliar(ex, frase), frase);
  });
  verificar.disabled = true;

  const atualizar = () => {
    linha.replaceChildren(...escolhidas.map((x, k) => h('button', {
      class: 'chip', type: 'button', onclick: () => { if (respondido()) return; escolhidas.splice(k, 1); atualizar(); },
    }, x.p)));
    banco.replaceChildren(...ordem.map(x => h('button', {
      class: 'chip' + (escolhidas.includes(x) ? ' usado' : ''), type: 'button',
      onclick: () => { if (respondido()) return; escolhidas.push(x); falarPalavra(x.p); atualizar(); },
    }, x.p)));
    verificar.disabled = escolhidas.length !== ordem.length;
  };
  caixa.append(h('div', { class: 'pergunta-ex' }, ex.pt), linha, banco, h('div', { style: 'height:22px' }), verificar);
  atualizar();
  setTeclas(teclas({ Enter: () => verificar.click(), Backspace: () => { if (!respondido() && escolhidas.length) { escolhidas.pop(); atualizar(); } } }));
}
let falaTimer;
function falarPalavra(p) { clearTimeout(falaTimer); falaTimer = setTimeout(() => falar(p), 30); }

// Escolha entre opções (usado por lacuna e escolher)
function opcoesClicaveis(caixa, opcoes, correta, aoEscolher, setTeclas) {
  const lista = h('div', { class: 'opcoes' });
  const botoes = embaralhar(opcoes).map((op, i) => {
    const b = h('button', { class: 'opcao', type: 'button' }, h('span', { class: 'tecla' }, i + 1), h('span', { class: 'de', style: 'font-size:19px' }, op));
    b.addEventListener('click', () => {
      if (b.disabled) return;
      botoes.forEach(x => (x.disabled = true));
      const ok = op === correta;
      b.classList.add(ok ? 'certa' : 'errada');
      if (!ok) botoes.find(x => x.dataset.v === correta)?.classList.add('certa');
      aoEscolher(op, ok);
    });
    b.dataset.v = op;
    return b;
  });
  lista.append(...botoes);
  caixa.append(lista);
  const mapa = {}; botoes.forEach((b, i) => (mapa[i + 1] = () => b.click()));
  setTeclas(teclas(mapa));
}

function lacuna(caixa, ex, feedback, respondido, nivel, setTeclas) {
  const [antes, depois] = ex.frase.split('___');
  const buraco = h('span', { class: 'buraco' }, ' ');
  caixa.append(h('div', { class: 'enunciado' }, ex.pt), h('div', { class: 'frase-lacuna' }, antes, buraco, depois));
  opcoesClicaveis(caixa, ex.opcoes, ex.resposta, (op, ok) => {
    buraco.textContent = ex.resposta;
    feedback({ status: ok ? 'certo' : 'errado' }, op);
  }, setTeclas);
}

function escolher(caixa, ex, feedback, respondido, nivel, setTeclas) {
  caixa.append(h('div', { class: 'pergunta-ex' }, ex.pergunta));
  opcoesClicaveis(caixa, ex.opcoes, ex.resposta, (op, ok) => feedback({ status: ok ? 'certo' : 'errado' }, op), setTeclas);
}

function escrita(caixa, ex, feedback, respondido, topo) {
  const verificar = () => { if (!respondido() && campo.input.value.trim()) feedback(avaliar(ex, campo.input.value), campo.input.value); };
  const campo = campoTexto({ aoEnter: verificar });
  caixa.append(...topo, campo.el, botaoVerificar(verificar));
  setTimeout(() => campo.input.focus({ preventScroll: true }), 80);
}

function traduzir(caixa, ex, feedback, respondido) {
  escrita(caixa, ex, feedback, respondido, [h('div', { class: 'pergunta-ex' }, ex.pt)]);
}

function transformar(caixa, ex, feedback, respondido) {
  escrita(caixa, ex, feedback, respondido, [
    h('div', { class: 'linha-botoes', style: 'margin-bottom:10px' }, h('span', { class: 'de-medio' }, ex.de), botoesAudio(ex.de, { comLento: false })),
    h('div', { class: 'instrucao' }, icone('seta', 14), ex.instrucao),
  ]);
}

function ditado(caixa, ex, feedback, respondido) {
  const tocar = h('button', { class: 'btn', type: 'button' }, icone('som', 18), 'Ouvir');
  tocar.onclick = () => falar(ex.de, { botao: tocar });
  const lento = h('button', { class: 'btn', type: 'button' }, 'Devagar');
  lento.onclick = () => falar(ex.de, { lento: true, botao: lento });
  escrita(caixa, ex, feedback, respondido, [
    h('div', { class: 'pergunta-ex' }, 'Escreva o que você ouvir.'),
    h('div', { class: 'linha-botoes', style: 'margin-bottom:18px' }, tocar, lento),
  ]);
  setTimeout(() => falar(ex.de), 350);
}

/**
 * Sessão com vários exercícios em sequência.
 */
export function sessaoExercicios(alvo, lista, { onFim, aoProgresso, nivel = 1 } = {}) {
  let i = 0, certos = 0;
  const proximo = () => {
    aoProgresso?.(i / lista.length);
    if (i >= lista.length) { onFim?.({ total: lista.length, certos }); return; }
    const ex = lista[i];
    mostrarExercicio(alvo, ex, (certo) => { if (certo) certos++; i++; proximo(); }, { nivel });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  proximo();
}

// Escolhe exercícios: primeiro os nunca feitos, depois os que você errou.
export function selecionarExercicios(lista, n) {
  const H = P.E.historico;
  const pontos = (ex) => {
    const st = H[ex.id];
    if (!st) return 3 + Math.random();
    if (st.ultimoCerto === false) return 2.5 + Math.random();
    return (1 - st.c / st.t) + Math.random() * 0.8;
  };
  return lista.map(ex => [ex, pontos(ex)]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
}
