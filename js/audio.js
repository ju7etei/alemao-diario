// Áudio grátis com a voz alemã do próprio navegador (Web Speech API).
import { h, icone } from './ui.js';

const synth = window.speechSynthesis;
let vozAlema = null;
const CHAVE_VOZ = 'alemao-voz';

// Preferências guardadas só neste aparelho: voz escolhida e ritmo.
let pref = { uri: null, ritmo: 1 };
try { pref = { ...pref, ...JSON.parse(localStorage.getItem(CHAVE_VOZ) || '{}') }; } catch {}
const salvarPref = () => { try { localStorage.setItem(CHAVE_VOZ, JSON.stringify(pref)); } catch {} };

export const RITMOS = [
  { valor: 0.85, nome: 'Calmo' },
  { valor: 1, nome: 'Natural' },
  { valor: 1.1, nome: 'Rápido' },
];
const velNormal = () => 0.95 * pref.ritmo;
const velLenta = () => 0.72 * pref.ritmo;

// Classifica a voz pela qualidade do som (quanto maior, mais natural).
function qualidade(v) {
  const id = `${v.name} ${v.voiceURI}`;
  if (/natural|neural|online/i.test(id)) return { pontos: 30, rotulo: 'Natural' };   // Edge (Microsoft)
  if (/premium/i.test(id)) return { pontos: 28, rotulo: 'Premium' };                  // Apple baixada
  if (/siri/i.test(id)) return { pontos: 26, rotulo: 'Siri' };
  if (/enhanced|erweitert|melhorad|verbessert/i.test(id)) return { pontos: 22, rotulo: 'Melhorada' };
  if (/google/i.test(id)) return { pontos: 18, rotulo: 'Boa' };
  if (/eddy|flo|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley|eloquence/i.test(id)) return { pontos: 0, rotulo: 'Robótica' };
  return { pontos: 8, rotulo: 'Básica' };
}

function vozesAlemas() {
  if (!synth) return [];
  return synth.getVoices().filter(v => /^de(-|_|$)/i.test(v.lang));
}

export function listarVozes() {
  return vozesAlemas()
    .map(v => {
      const q = qualidade(v);
      let pontos = q.pontos;
      if (/de[-_]DE/i.test(v.lang)) pontos += 2;
      if (/anna|petra|helena|katja|amala|conrad|killian|florian|seraphina|markus|yannick/i.test(v.name)) pontos += 1;
      return { voz: v, uri: v.voiceURI, nome: v.name.replace(/\s*[(-].*$/, '').replace(/^Microsoft\s*/i, '').replace(/\s+Online$/i, '').trim() || v.name, regiao: v.lang, rotulo: q.rotulo, pontos };
    })
    .sort((a, b) => b.pontos - a.pontos || a.nome.localeCompare(b.nome));
}

function escolherVoz() {
  const lista = listarVozes();
  if (!lista.length) return;
  vozAlema = (pref.uri && lista.find(x => x.uri === pref.uri)?.voz) || lista[0].voz;
}

export function definirVoz(uri) { pref.uri = uri || null; salvarPref(); escolherVoz(); }
export function definirRitmo(valor) { pref.ritmo = valor; salvarPref(); }
export const ritmoAtual = () => pref.ritmo;
export const vozAtual = () => vozAlema?.voiceURI || null;
export const vozEscolhida = () => pref.uri;
// Avisa quando a lista de vozes do navegador muda (ela carrega aos poucos).
const ouvintesVozes = new Set();
export function aoMudarVozes(fn) { ouvintesVozes.add(fn); return () => ouvintesVozes.delete(fn); }

if (synth) {
  escolherVoz();
  synth.addEventListener?.('voiceschanged', () => { escolherVoz(); ouvintesVozes.forEach(fn => fn()); });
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

export function falar(texto, { lento = false, botao = null, voz = null } = {}) {
  return new Promise((resolve) => {
    if (!synth || !texto) return resolve();
    pararMicrofone(); // com o microfone aberto, o iPhone/Mac costuma silenciar a voz
    const ocupado = synth.speaking || synth.pending;
    parar();
    const meu = ++pedido;
    const u = new SpeechSynthesisUtterance(texto.replace(/[–—]/g, ','));
    if (!vozAlema) escolherVoz();
    const v = voz || vozAlema;
    u.lang = v?.lang || 'de-DE';
    if (v) u.voice = v;
    u.rate = lento ? velLenta() : velNormal();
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
    const vigia = setTimeout(fim, 2500 + texto.length * (lento ? 140 : 90) / pref.ritmo);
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
