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
  // iPhone/Safari só liberam a voz depois do primeiro toque na página: "acorda" a voz nesse toque.
  const destravar = () => { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch {} };
  document.addEventListener('pointerdown', destravar, { once: true, capture: true });
}

export const temAudio = () => !!synth;
export const temVozAlema = () => !!vozAlema;

let botaoAtivo = null;
export function parar() {
  if (synth) synth.cancel();
  if (botaoAtivo) { botaoAtivo.classList.remove('tocando'); botaoAtivo = null; }
}

const falando = new Set(); // evita que o navegador descarte a fala no meio (bug do Chrome)
let pedido = 0;

export function falar(texto, { lento = false, botao = null } = {}) {
  return new Promise((resolve) => {
    if (!synth || !texto) return resolve();
    pararMicrofone(); // com o microfone aberto, o iPhone/Mac costuma silenciar a voz
    const ocupado = synth.speaking || synth.pending;
    parar();
    const meu = ++pedido;
    const u = new SpeechSynthesisUtterance(texto.replace(/[–—]/g, ','));
    u.lang = 'de-DE';
    if (!vozAlema) escolherVoz();
    if (vozAlema) u.voice = vozAlema;
    u.rate = lento ? VEL_LENTA : VEL_NORMAL;
    if (botao) { botao.classList.add('tocando'); botaoAtivo = botao; }
    let feito = false;
    const fim = () => {
      if (feito) return; feito = true;
      falando.delete(u); clearTimeout(vigia);
      if (botao) botao.classList.remove('tocando');
      if (botaoAtivo === botao) botaoAtivo = null;
      resolve();
    };
    u.onend = fim; u.onerror = fim;
    // Se o navegador nunca avisar o fim, libera depois do tempo esperado.
    const vigia = setTimeout(fim, 2500 + texto.length * (lento ? 140 : 90));
    falando.add(u);
    const tocar = () => { if (meu !== pedido) return fim(); try { synth.resume(); } catch {} synth.speak(u); };
    // Falar logo depois de cancelar faz o Safari/Chrome engolir a frase: espera um instante.
    if (ocupado) setTimeout(tocar, 120); else tocar();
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

let recAtivo = null;

// Desliga o microfone. suave=true espera o resultado do que já foi falado.
export function pararMicrofone(suave = false) {
  const r = recAtivo;
  if (!r) return;
  if (suave) r._fechar?.();
  else { recAtivo = null; try { r.abort(); } catch {} r._terminar?.(); }
}

/**
 * Ouve uma frase em alemão e devolve as transcrições possíveis.
 * O microfone sempre fecha sozinho: após ~1,5 s de silêncio, após 10 s no total,
 * ou quando pararMicrofone() é chamado.
 */
export function ouvirFala({ aoParcial, silencioMs = 1500, maxMs = 10000, inicioMs = 6000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!Reconhecimento) return reject(new Error('sem-suporte'));
    pararMicrofone();
    if (synth) synth.cancel();
    const r = new Reconhecimento();
    recAtivo = r;
    r.lang = 'de-DE';
    r.continuous = false;
    r.interimResults = true; // o Safari só entrega resultados de forma confiável assim
    r.maxAlternatives = 3;
    let texto = '', alternativas = [], acabou = false, erro = null;
    let tSilencio = setTimeout(() => fechar(), inicioMs); // ninguém falou
    const tMax = setTimeout(() => fechar(), maxMs);

    function fechar() {
      try { r.stop(); } catch {}
      // Se o navegador não avisar o fim, encerra assim mesmo.
      setTimeout(terminar, 600);
    }
    function terminar() {
      if (acabou) return;
      acabou = true;
      clearTimeout(tSilencio); clearTimeout(tMax);
      try { r.abort(); } catch {}
      if (recAtivo === r) recAtivo = null;
      const alts = [...new Set([texto, ...alternativas].map(x => x.trim()).filter(Boolean))];
      if (!alts.length && erro && erro !== 'no-speech' && erro !== 'aborted') reject(new Error(erro));
      else resolve(alts);
    }
    r._terminar = terminar;
    r._fechar = fechar;
    r.onresult = (e) => {
      const res = Array.from(e.results);
      texto = res.map(x => x[0].transcript).join(' ').replace(/\s+/g, ' ');
      const ultimo = res[res.length - 1];
      if (res.length === 1) alternativas = Array.from(ultimo).map(a => a.transcript);
      aoParcial?.(texto);
      clearTimeout(tSilencio);
      tSilencio = setTimeout(fechar, silencioMs);
    };
    r.onerror = (e) => { erro = e.error || 'erro'; terminar(); };
    r.onend = () => terminar();
    try { r.start(); } catch (e) { erro = 'start'; terminar(); }
  });
}

// Fecha o microfone se a pessoa sair da página ou trocar de aba.
document.addEventListener('visibilitychange', () => { if (document.hidden) { pararMicrofone(); parar(); } });
window.addEventListener('pagehide', () => pararMicrofone());

// Normalização tolerante: ignora pontuação, apóstrofos e a diferença ß/ss.
const normal = (s) => s.toLowerCase().replace(/['’`´]/g, '').replace(/ß/g, 'ss').replace(/[.,!?;:„“"–—-]/g, ' ').replace(/\s+/g, ' ').trim();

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
