// Pequenas ferramentas de interface: criar elementos, ícones, toast, teclado.

// append/replaceChildren ignoram null e false (assim dá para escrever `cond ? el : null`).
for (const nome of ['append', 'replaceChildren']) {
  const original = Element.prototype[nome];
  Element.prototype[nome] = function (...itens) {
    return original.apply(this, itens.flat(Infinity).filter(x => x != null && x !== false));
  };
}

export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) {
    if (f == null || f === false) continue;
    el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return el;
}

const ICONES = {
  inicio: '<path d="M4 11.5 12 4.5l8 7"/><path d="M6.5 10v9.5h11V10"/>',
  licao: '<circle cx="12" cy="12" r="9"/><path d="M10 8.6v6.8l5.6-3.4z"/>',
  cards: '<rect x="3.5" y="7" width="13" height="13" rx="2.2"/><path d="M7.5 3.5h10.8a2.2 2.2 0 0 1 2.2 2.2v10.8"/>',
  praticar: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><path d="M17 13.5v7M13.5 17h7"/>',
  escrever: '<path d="M4.5 19.5h4l10.2-10.2a2.1 2.1 0 0 0-3-3L5.5 16.5z"/><path d="M14.2 7.8l3 3"/>',
  noticias: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M7.5 9h5M7.5 12.5h9M7.5 15.5h6.5"/>',
  progresso: '<path d="M5 19.5v-6M11 19.5V8M17 19.5V4.5M3 19.5h18"/>',
  som: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18 6.5a7.8 7.8 0 0 1 0 11"/>',
  mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  voltar: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  chama: '<path d="M12 3.5c.8 3.6 5 5.2 5 9.7a5 5 0 0 1-10 0c0-2.4 1.3-3.6 1.9-5 .7 1.2 1.4 1.8 2.4 2.1C11 7.6 11.1 5.4 12 3.5z"/>',
  dica: '<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.4 10.9c.6.5.9 1.2.9 2.1h5c0-.9.3-1.6.9-2.1A6 6 0 0 0 12 3z"/>',
  relogio: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  externo: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13"/><path d="M18 14v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H10"/>',
  olho: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/>',
  repetir: '<path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4"/><path d="M4.5 4.5v4h4"/>',
  livro: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z"/>',
  ouvido: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 3.5-3 6.5a2.5 2.5 0 0 1-5 0"/><path d="M10 9.5a2 2 0 0 1 4 0"/>',
  frase: '<path d="M4 7h16M4 12h10M4 17h13"/>',
  troca: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
  baixar: '<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>',
  subir: '<path d="M12 15.5v-11M7 9l5-5 5 5M5 19.5h14"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
};

export function icone(nome, tam = 20, extraClasse = '') {
  const s = document.createElement('span');
  s.className = 'ico ' + extraClasse;
  s.innerHTML = `<svg width="${tam}" height="${tam}" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome] || ''}</svg>`;
  return s;
}

let toastTimer;
export function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('mostrar');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('mostrar'), 2400);
}

// Funções de limpeza que rodam quando o usuário muda de tela.
const limpezas = [];
export function aoSair(fn) { limpezas.push(fn); }
export function limpar() { while (limpezas.length) { try { limpezas.pop()(); } catch {} } }

// Atalhos de teclado válidos só na tela atual (ignorados enquanto se digita).
export function teclas(mapa) {
  const fn = (e) => {
    const alvo = e.target;
    const digitando = alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA');
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key === ' ' ? 'Space' : e.key;
    if (digitando && k !== 'Enter') return;
    if (e.defaultPrevented) return;
    if (mapa[k]) { const r = mapa[k](e); if (r !== false) e.preventDefault(); }
  };
  document.addEventListener('keydown', fn);
  const remover = () => document.removeEventListener('keydown', fn);
  aoSair(remover);
  return remover;
}

export function embaralhar(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function barra(pct) {
  const i = h('i');
  const b = h('div', { class: 'barra' }, i);
  requestAnimationFrame(() => requestAnimationFrame(() => { i.style.width = Math.max(0, Math.min(100, pct)) + '%'; }));
  return b;
}

export function seloCheck() {
  const s = h('span', { class: 'selo ok desenhar' });
  s.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  return s;
}
export function seloX() {
  const s = h('span', { class: 'selo nao' });
  s.append(icone('x', 16));
  return s;
}

// Etiqueta de gênero (der/die/das), sem cores.
export function etiquetaGenero(art, plural) {
  if (!art) return null;
  const cls = plural ? 'g-pl' : ({ der: 'g-der', die: 'g-die', das: 'g-das' }[art] || 'g-pl');
  const nome = plural ? 'plural' : ({ der: 'masculino', die: 'feminino', das: 'neutro' }[art] || '');
  return h('span', { class: 'g ' + cls, title: nome }, art);
}

export function legendaGeneros() {
  return h('div', { class: 'legenda-g' },
    h('span', {}, etiquetaGenero('der'), 'masculino'),
    h('span', {}, etiquetaGenero('die'), 'feminino'),
    h('span', {}, etiquetaGenero('das'), 'neutro'),
    h('span', {}, etiquetaGenero('die', true), 'plural'),
  );
}

// Campo de texto com teclas ä ö ü ß (o teclado do Mac/celular nem sempre tem).
export function campoTexto({ placeholder = 'Escreva em alemão…', multilinha = false, aoEnter } = {}) {
  const input = multilinha
    ? h('textarea', { class: 'campo', placeholder, spellcheck: 'false', autocapitalize: 'sentences', autocomplete: 'off', lang: 'de' })
    : h('input', { class: 'campo', placeholder, spellcheck: 'false', autocapitalize: 'sentences', autocomplete: 'off', autocorrect: 'off', lang: 'de' });
  if (aoEnter) input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); aoEnter(); } });
  const inserir = (c) => {
    const ini = input.selectionStart ?? input.value.length, fim = input.selectionEnd ?? input.value.length;
    input.value = input.value.slice(0, ini) + c + input.value.slice(fim);
    input.focus(); input.selectionStart = input.selectionEnd = ini + c.length;
    input.dispatchEvent(new Event('input'));
  };
  const teclasU = h('div', { class: 'teclas-umlaut' },
    ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map(c => h('button', { type: 'button', onmousedown: (e) => e.preventDefault(), onclick: () => inserir(c) }, c)));
  return { el: h('div', {}, input, teclasU), input };
}

export function tempoRelativo(dias) {
  if (dias <= 0) return 'hoje';
  if (dias === 1) return '1 d';
  if (dias < 30) return dias + ' d';
  if (dias < 365) return Math.round(dias / 30) + ' m';
  return Math.round(dias / 365) + ' a';
}
