// Áudio grátis com a voz alemã do próprio navegador (Web Speech API).
import { h, icone } from './ui.js';

const synth = window.speechSynthesis;
let vozAlema = null;
export const VEL_NORMAL = 0.92;
export const VEL_LENTA = 0.62;

function escolherVoz() {
  if (!synth) return;
  const vozes = synth.getVoices().filter(v => /^de(-|_|$)/i.test(v.lang));
  if (!vozes.length) return;
  // Prefere vozes de melhor qualidade quando existem.
  const pontos = (v) => {
    let p = 0;
    if (/de[-_]DE/i.test(v.lang)) p += 5;
    if (/premium|enhanced|erweitert|natural|neural/i.test(v.name)) p += 10;
    if (/google/i.test(v.name)) p += 4;
    if (/anna|petra|helena|katja|marlene|vicki|markus|yannick/i.test(v.name)) p += 3;
    if (v.localService) p += 1;
    return p;
  };
  vozAlema = vozes.sort((a, b) => pontos(b) - pontos(a))[0];
}
if (synth) {
  escolherVoz();
  synth.addEventListener?.('voiceschanged', escolherVoz);
}

export const temAudio = () => !!synth;
export const temVozAlema = () => !!vozAlema;

let botaoAtivo = null;
export function parar() {
  if (synth) synth.cancel();
  if (botaoAtivo) { botaoAtivo.classList.remove('tocando'); botaoAtivo = null; }
}

export function falar(texto, { lento = false, botao = null } = {}) {
  return new Promise((resolve) => {
    if (!synth) return resolve();
    parar();
    const u = new SpeechSynthesisUtterance(texto.replace(/[–—]/g, ','));
    u.lang = 'de-DE';
    if (vozAlema) u.voice = vozAlema;
    u.rate = lento ? VEL_LENTA : VEL_NORMAL;
    if (botao) { botao.classList.add('tocando'); botaoAtivo = botao; }
    const fim = () => { if (botao) botao.classList.remove('tocando'); if (botaoAtivo === botao) botaoAtivo = null; resolve(); };
    u.onend = fim; u.onerror = fim;
    synth.speak(u);
  });
}

// Par de botões: velocidade normal + lenta.
export function botoesAudio(texto, { comLento = true } = {}) {
  const normal = h('button', { class: 'btn-icone', type: 'button', title: 'Ouvir', 'aria-label': 'Ouvir' }, icone('som', 18));
  normal.addEventListener('click', (e) => { e.stopPropagation(); falar(texto, { botao: normal }); });
  const par = h('span', { class: 'audio-par' }, normal);
  if (comLento) {
    const lento = h('button', { class: 'btn-icone btn-lento', type: 'button', title: 'Ouvir devagar' }, 'lento');
    lento.addEventListener('click', (e) => { e.stopPropagation(); falar(texto, { lento: true, botao: lento }); });
    par.append(lento);
  }
  return par;
}

// Reconhecimento de voz (Chrome e Safari). Gratuito, mas depende do navegador.
const Reconhecimento = window.SpeechRecognition || window.webkitSpeechRecognition;
export const temMicrofone = () => !!Reconhecimento;

export function ouvirFala() {
  return new Promise((resolve, reject) => {
    if (!Reconhecimento) return reject(new Error('sem suporte'));
    const r = new Reconhecimento();
    r.lang = 'de-DE';
    r.interimResults = false;
    r.maxAlternatives = 3;
    let pronto = false;
    r.onresult = (e) => {
      pronto = true;
      const alts = Array.from(e.results[0]).map(a => a.transcript);
      resolve(alts);
    };
    r.onerror = (e) => { if (!pronto) reject(new Error(e.error || 'erro')); };
    r.onend = () => { if (!pronto) resolve([]); };
    r.start();
  });
}

const normal = (s) => s.toLowerCase().replace(/[.,!?;:„“"–—-]/g, ' ').replace(/\s+/g, ' ').trim();

// Compara o que você falou com a frase esperada (por palavras).
export function compararFala(esperado, alternativas) {
  const alvo = normal(esperado).split(' ');
  let melhor = { nota: 0, palavras: alvo.map(p => ({ p, ok: false })), dito: alternativas[0] || '' };
  for (const alt of alternativas) {
    const ditas = new Set(normal(alt).split(' '));
    const palavras = alvo.map(p => ({ p, ok: ditas.has(p) }));
    const nota = palavras.filter(x => x.ok).length / alvo.length;
    if (nota > melhor.nota) melhor = { nota, palavras, dito: alt };
  }
  return melhor;
}
