// Sessão de flashcards (frente/verso com animação de virar).
import { h, icone, teclas, etiquetaGenero, tempoRelativo } from './ui.js';
import { botoesAudio, falar, parar } from './audio.js';
import * as P from './progresso.js';
import * as srs from './srs.js';

export function versoCard(card) {
  const frag = [];
  if (card.vocab?.length) {
    frag.push(h('div', { class: 'vocab' }, card.vocab.map(v =>
      h('div', {},
        etiquetaGenero(v.art, v.plural),
        h('span', { class: 'palavra' }, v.de),
        v.pl ? h('span', { class: 'trad pequeno' }, `· pl. ${v.pl}`) : null,
        h('span', { class: 'trad' }, '— ' + v.pt)))));
  }
  if (card.uso) frag.push(h('div', { class: 'uso' }, icone('dica', 16), h('span', {}, card.uso)));
  return frag;
}

/**
 * Mostra uma fila de cards. novos=true: apresentação (alemão primeiro).
 * onFim({ total, certos })
 */
export function sessaoCards(alvo, cards, { novos = false, onFim, aoProgresso, agendar = true } = {}) {
  const fila = cards.map(c => ({ c, tentativa: 0 }));
  const total = cards.length;
  let concluidos = 0, certos = 0;
  const jaAvaliado = new Set();
  let removerTeclas = null;

  function mostrar() {
    if (removerTeclas) removerTeclas();
    parar();
    if (!fila.length) { onFim?.({ total, certos }); return; }
    aoProgresso?.(concluidos / total);
    const item = fila.shift();
    const card = item.c;
    const st = P.estadoCard(card.id);
    // Card já conhecido: frente em português (você produz o alemão).
    const produzir = !novos && st && st.reps >= 2 && item.tentativa === 0;

    const frenteConteudo = produzir
      ? [h('div', { class: 'de-medio' }, card.pt), h('div', { class: 'dica-toque' }, 'Diga a frase em alemão em voz alta e depois vire o card.')]
      : [h('div', { class: 'de-grande' }, card.de), h('div', {}, botoesAudio(card.de))];

    const frente = h('div', { class: 'face frente' },
      h('div', { class: 'rotulo-face' }, h('span', {}, novos ? 'Frase nova' : produzir ? 'Português → Alemão' : 'Alemão → Português'), h('span', {}, `${concluidos + 1} / ${total}`)),
      h('div', { class: 'centro' }, frenteConteudo),
      h('div', { class: 'dica-toque' }, 'Toque para virar ', h('kbd', {}, 'espaço')));

    const verso = h('div', { class: 'face verso' },
      h('div', { class: 'rotulo-face' }, h('span', {}, 'Resposta'), botoesAudio(card.de)),
      h('div', { class: 'centro' },
        h('div', { class: 'de-grande' }, card.de),
        h('div', { class: 'pt' }, card.pt),
        ...versoCard(card)));

    const flash = h('div', { class: 'flash', tabindex: '0', role: 'button', 'aria-label': 'Virar card' }, h('div', { class: 'flash-inner' }, frente, verso));
    const notas = h('div', { class: 'notas', style: 'visibility:hidden' });
    let virado = false;

    const virar = () => {
      if (virado) return;
      virado = true;
      flash.classList.add('virado');
      notas.style.visibility = 'visible';
      notas.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
      setTimeout(() => falar(card.de), 250);
    };
    flash.addEventListener('click', (e) => { if (!e.target.closest('button')) virar(); });

    let saindo = false;
    const avaliar = (q) => {
      if (!virado || saindo) return;
      saindo = true;
      if (agendar && !jaAvaliado.has(card.id)) { P.avaliarCard(card.id, q); jaAvaliado.add(card.id); }
      if (q >= 3) { concluidos++; if (item.tentativa === 0) certos++; }
      else { fila.splice(Math.min(3, fila.length), 0, { c: card, tentativa: item.tentativa + 1 }); }
      const dir = q >= 3 ? 1 : -1;
      flash.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${dir * 40}px) rotate(${dir * 2}deg)`, opacity: 0 }], { duration: 220, easing: 'ease-in' }).onfinish = mostrar;
    };

    for (const n of srs.NOTAS) {
      const dias = agendar && !jaAvaliado.has(card.id) ? srs.previa(st, n.q) : null;
      const sub = n.q === 0 ? 'repetir já' : dias != null ? tempoRelativo(dias) : '';
      notas.append(h('button', { class: 'btn' + (n.q === 4 ? ' primario' : ''), type: 'button', onclick: () => avaliar(n.q) },
        n.rotulo, h('small', {}, sub)));
    }

    alvo.replaceChildren(flash, notas);
    flash.focus({ preventScroll: true });
    if (!produzir) setTimeout(() => falar(card.de), 300);

    removerTeclas = teclas({
      Space: () => virar(), Enter: () => (virado ? avaliar(4) : virar()),
      1: () => avaliar(0), 2: () => avaliar(3), 3: () => avaliar(4), 4: () => avaliar(5),
    });
  }
  mostrar();
}
