// Lição do dia: revisão → gramática → frases novas → exercícios → texto → ouvir e repetir.
import { h, icone, teclas, embaralhar, toast, limpar, aoSair } from './ui.js';
import { botoesAudio, falar, parar, temMicrofone, ouvirFala, compararFala, pararMicrofone } from './audio.js';
const recAtivoNaTela = () => !!document.querySelector('.mic.gravando');
import { sessaoCards } from './cards.js';
import { sessaoExercicios, selecionarExercicios, ordenarDeCard, podeOrdenar } from './exercicios.js';
import * as P from './progresso.js';
import { hoje } from './datas.js';

const POR_NIVEL = {
  revisao: [10, 15, 20],
  novos: [5, 7, 9],
  exercicios: [7, 9, 11],
};

export function unidadeAtual(C) {
  const disponiveis = C.unidades.filter(u => u.disponivel);
  return disponiveis.find(u => u.id === P.E.unidadeAtual) || disponiveis[0];
}

export function progressoUnidade(u) {
  if (!u.disponivel || !u.cards.length) return 0;
  let pts = 0;
  for (const c of u.cards) {
    const st = P.E.cards[c.id];
    if (!st) continue;
    pts += st.int >= 21 ? 1 : st.reps >= 2 ? 0.7 : st.reps >= 1 ? 0.45 : 0.25;
  }
  return pts / u.cards.length;
}

function cardsNovos(C, u, n) {
  const naoVistos = (lista) => lista.filter(c => !P.E.cards[c.id]);
  // Primeiro os cards extras criados a partir dos seus erros (no máximo 3 por dia).
  const extras = naoVistos(C.cardsExtras).slice(0, 3);
  let lista = [...extras, ...naoVistos(u.cards)];
  if (lista.length < n) {
    // Unidade acabando: pega da próxima já disponível.
    const prox = C.unidades.filter(x => x.disponivel && x.numero > u.numero);
    for (const x of prox) lista.push(...naoVistos(x.cards));
  }
  return lista.slice(0, n);
}

export function montarPlano(C) {
  const nivel = P.E.nivel - 1;
  const u = unidadeAtual(C);
  const revisao = P.cardsVencidos(C.porId).slice(0, POR_NIVEL.revisao[nivel]);
  const novos = cardsNovos(C, u, POR_NIVEL.novos[nivel]);
  const idxG = (P.E.gramatica[u.id] || 0) % Math.max(1, u.gramatica.length);
  const gramatica = u.gramatica[idxG];

  const ld = C.licaoDia && C.licaoDia.data === hoje() ? C.licaoDia : null;
  const extrasDia = (ld?.exercicios || []).map(e => ({ ...e, unidade: e.unidade || u.id }));
  const nEx = POR_NIVEL.exercicios[nivel];
  const anteriores = C.unidades.filter(x => x.disponivel && x.numero < u.numero).flatMap(x => x.exercicios);
  const revisaoEx = selecionarExercicios(anteriores, 2);
  const auto = novos.filter(podeOrdenar).slice(0, 2).map(ordenarDeCard);
  const daUnidade = selecionarExercicios(u.exercicios, Math.max(3, nEx - revisaoEx.length - auto.length - Math.min(4, extrasDia.length)));
  const exercicios = [...extrasDia.slice(0, 4), ...embaralhar([...daUnidade, ...revisaoEx, ...auto])];

  const texto = ld?.texto || u.texto;
  const repetir = (novos.length ? novos : u.cards.filter(c => P.E.cards[c.id])).filter(c => c.de.length < 70).slice(0, 3);

  const passos = [];
  if (revisao.length) passos.push({ id: 'revisao', titulo: 'Revisão', detalhe: `${revisao.length} cards`, min: revisao.length * 0.3 });
  if (gramatica) passos.push({ id: 'gramatica', titulo: 'Gramática', detalhe: gramatica.titulo, min: 3 });
  if (novos.length) passos.push({ id: 'novos', titulo: 'Frases novas', detalhe: `${novos.length} frases`, min: novos.length * 0.6 });
  passos.push({ id: 'exercicios', titulo: 'Montar frases', detalhe: `${exercicios.length} exercícios`, min: exercicios.length * 0.8 });
  if (texto) passos.push({ id: 'texto', titulo: 'Texto', detalhe: texto.titulo, min: 4 });
  if (repetir.length) passos.push({ id: 'repetir', titulo: 'Ouvir e repetir', detalhe: `${repetir.length} frases`, min: 2 });

  const minutos = Math.round(passos.reduce((s, p) => s + p.min, 0));
  return { u, ld, revisao, novos, gramatica, idxG, exercicios, texto, repetir, passos, minutos };
}

// ---------- Telas de cada passo ----------

export function telaGramatica(alvo, g, onFim) {
  const tabela = g.tabela ? h('div', { class: 'tabela-wrap' }, h('table', { class: 'tabela' },
    h('thead', {}, h('tr', {}, g.tabela[0].map(c => h('th', {}, c)))),
    h('tbody', {}, g.tabela.slice(1).map(l => h('tr', {}, l.map(c => h('td', {}, c)))))) ) : null;
  alvo.replaceChildren(h('div', { class: 'gramatica' },
    h('div', { class: 'eyebrow' }, 'Gramática'),
    h('h1', {}, g.titulo),
    h('div', { class: 'explic', style: 'margin-top:16px', html: g.explicacao }),
    tabela,
    g.exemplos?.length ? h('div', { style: 'margin-top:10px' }, g.exemplos.map(e => h('div', { class: 'exemplo' },
      h('div', { class: 'txt' }, h('div', { class: 'de de-medio' }, e.de), h('div', { class: 'pt' }, e.pt)), botoesAudio(e.de)))) : null,
    g.dica ? h('div', { class: 'dica' }, icone('dica', 20), h('div', {}, g.dica)) : null,
    onFim ? h('div', { style: 'margin-top:28px' }, h('button', { class: 'btn primario bloco', type: 'button', onclick: onFim }, 'Entendi', icone('seta', 18))) : null,
  ));
  if (onFim) teclas({ Enter: onFim });
}

export function telaTexto(alvo, t, onFim) {
  const falas = t.linhas.map(l => {
    const el = h('div', { class: 'fala' },
      h('div', {}, l.quem && t.linhas.some(x => x.quem !== l.quem) ? h('div', { class: 'quem' }, l.quem) : null, h('div', { class: 'de' }, l.de), h('div', { class: 'pt' }, l.pt)),
      botoesAudio(l.de, { comLento: true }));
    return { l, el };
  });
  const dialogo = h('div', { class: 'dialogo' }, falas.map(f => f.el));
  let tocando = false;
  const ouvirTudo = h('button', { class: 'btn', type: 'button' }, icone('som', 18), 'Ouvir tudo');
  ouvirTudo.onclick = async () => {
    if (tocando) { tocando = false; parar(); return; }
    tocando = true; ouvirTudo.lastChild.textContent = 'Parar';
    for (const f of falas) {
      if (!tocando) break;
      f.el.classList.add('ativa');
      await falar(f.l.de);
      f.el.classList.remove('ativa');
      await new Promise(r => setTimeout(r, 350));
    }
    tocando = false; ouvirTudo.lastChild.textContent = 'Ouvir tudo';
  };
  const corpo = h('div', {});
  const traduzir = h('button', { class: 'btn fantasma', type: 'button', onclick: () => corpo.classList.toggle('mostrar-pt') }, icone('olho', 18), 'Tradução');
  const perguntas = h('div', { class: 'secao' });
  let certos = 0;
  const seguir = h('button', { class: 'btn primario bloco', type: 'button', onclick: () => onFim({ total: t.perguntas?.length || 0, certos }) }, 'Continuar', icone('seta', 18));

  if (t.perguntas?.length) {
    perguntas.append(h('h2', {}, 'Você entendeu?'));
    let respondidas = 0;
    seguir.disabled = true;
    t.perguntas.forEach((q) => {
      const correta = q.opcoes[q.resposta];
      const bloco = h('div', { style: 'margin-bottom:22px' }, h('div', { style: 'font-weight:560;margin-bottom:10px' }, q.pergunta));
      const lista = h('div', { class: 'opcoes' });
      const bts = embaralhar(q.opcoes).map(op => {
        const b = h('button', { class: 'opcao', type: 'button' }, op);
        b.onclick = () => {
          if (b.disabled) return;
          bts.forEach(x => (x.disabled = true));
          const ok = op === correta;
          if (ok) certos++;
          b.classList.add(ok ? 'certa' : 'errada');
          if (!ok) bts.find(x => x.textContent === correta)?.classList.add('certa');
          P.registrarExercicio({ tipo: 'compreensao', tema: 'compreensao', unidade: t.unidade, pergunta: q.pergunta, resposta: correta }, ok, op);
          if (++respondidas === t.perguntas.length) seguir.disabled = false;
        };
        return b;
      });
      lista.append(...bts); bloco.append(lista); perguntas.append(bloco);
    });
  }
  corpo.append(
    h('div', { class: 'eyebrow' }, 'Texto curto'),
    h('h1', { class: 'de' }, t.titulo),
    t.titulo_pt ? h('p', { class: 'sub' }, t.titulo_pt) : null,
    h('div', { class: 'linha-botoes', style: 'margin:18px 0 10px' }, ouvirTudo, traduzir),
    dialogo, perguntas, onFim ? seguir : null);
  alvo.replaceChildren(corpo);
}

export function telaRepetir(alvo, cards, onFim, { esconder = false } = {}) {
  let i = 0, bons = 0;
  const proximo = () => {
    if (i >= cards.length) { onFim?.({ total: cards.length, certos: bons }); return; }
    const c = cards[i];
    const texto = h('div', { class: 'de-grande' + (esconder ? ' oculto-blur' : '') }, c.de);
    if (esconder) texto.onclick = () => texto.classList.remove('oculto-blur');
    const resultado = h('div', { class: 'transcricao', 'aria-live': 'polite' });
    const seguir = h('button', { class: 'btn primario', type: 'button' }, i + 1 < cards.length ? 'Próxima' : 'Concluir', icone('seta', 18));
    let acertou = false;
    seguir.onclick = () => { pararMicrofone(); i++; proximo(); };
    const conteudo = [
      h('div', { class: 'eyebrow' }, `Ouvir e repetir · ${i + 1} de ${cards.length}`),
      h('div', { class: 'repetir-centro' },
        h('p', { class: 'sub' }, 'Ouça, depois repita em voz alta. Imite a melodia da frase.'),
        texto, h('div', { class: 'sub' }, c.pt),
        h('div', { style: 'margin-top:16px' }, botoesAudio(c.de))),
    ];
    if (temMicrofone()) {
      const mic = h('button', { class: 'mic', type: 'button', 'aria-label': 'Gravar' }, icone('mic', 28));
      const dica = h('div', { class: 'pequeno sub' }, 'Toque e fale');
      mic.onclick = async () => {
        // Tocar de novo enquanto grava = terminei de falar.
        if (mic.classList.contains('gravando')) { pararMicrofone(true); return; }
        parar(); mic.classList.add('gravando'); dica.textContent = 'Fale agora… (toque para terminar)';
        resultado.replaceChildren(h('span', { class: 'falta' }, 'Ouvindo…'));
        try {
          const alts = await ouvirFala({ aoParcial: (t) => resultado.replaceChildren(h('span', {}, t)) });
          if (!alts.length) {
            resultado.replaceChildren(h('div', { class: 'pequeno sub', style: 'font-family:var(--sans)' }, 'Não ouvi nada. Toque no microfone e fale logo em seguida, perto do aparelho.'));
          } else {
            const r = compararFala(c.de, alts);
            resultado.replaceChildren(
              h('div', {}, ...r.palavras.flatMap((p, k) => [h('span', { class: p.ok ? 'ok' : 'falta' }, p.p), k < r.palavras.length - 1 ? ' ' : ''])),
              h('div', { class: 'pequeno sub', style: 'margin-top:6px;font-family:var(--sans)' }, `Entendi: “${r.dito}”`));
            const msg = r.nota >= 0.85 ? 'Ausgezeichnet! Excelente.' : r.nota >= 0.5 ? 'Quase! As palavras sublinhadas saíram claras; as cinzas, não.' : 'Tente de novo, mais devagar. Ouça primeiro no modo lento.';
            resultado.append(h('div', { style: 'margin-top:8px;font-family:var(--sans);font-weight:600' }, `${Math.round(r.nota * 100)}% · ${msg}`));
            if (r.nota >= 0.85 && !acertou) { bons++; acertou = true; }
          }
        } catch (e) {
          const m = e.message;
          resultado.textContent = m === 'not-allowed' ? 'O microfone está bloqueado. Permita o uso do microfone para este site nas configurações do navegador.'
            : m === 'service-not-allowed' ? 'O reconhecimento de voz está desligado. Mac: Ajustes do Sistema → Teclado → Ditado (ative). iPhone: Ajustes → Geral → Teclado → Ativar Ditado.'
            : m === 'network' ? 'O reconhecimento de voz precisa de internet. Verifique a conexão.'
            : m === 'audio-capture' ? 'Não encontrei um microfone neste aparelho.'
            : 'Não consegui ouvir. Tente de novo.';
        }
        mic.classList.remove('gravando'); dica.textContent = 'Toque e fale';
      };
      conteudo.push(h('div', { style: 'text-align:center' }, mic, dica), h('div', { style: 'text-align:center;margin-top:12px' }, resultado));
    } else {
      conteudo.push(h('p', { class: 'pequeno sub', style: 'text-align:center;margin-top:20px' }, 'Seu navegador não reconhece voz: repita em voz alta e compare com o áudio.'));
    }
    conteudo.push(h('div', { class: 'linha-botoes direita', style: 'margin-top:28px' }, seguir));
    alvo.replaceChildren(...conteudo);
    setTimeout(() => { if (!recAtivoNaTela()) falar(c.de); }, 400);
  };
  aoSair(() => pararMicrofone());
  proximo();
}

// ---------- A lição ----------

export async function telaLicao(view, params, C) {
  const plano = montarPlano(C);
  const feitaHoje = P.licaoDeHoje().length > 0;

  const intro = () => {
    view.replaceChildren(
      h('div', { class: 'eyebrow' }, `Unidade ${plano.u.numero} · ${plano.u.titulo}`),
      h('h1', {}, feitaHoje ? 'Mais uma lição?' : 'Lição de hoje'),
      h('p', { class: 'sub' }, `Cerca de ${Math.max(10, plano.minutos)} minutos · nível ${P.NOMES_NIVEL[P.E.nivel]}`),
      plano.ld?.mensagem ? h('div', { class: 'dica' }, icone('dica', 20), h('div', {}, plano.ld.mensagem)) : null,
      h('div', { class: 'painel', style: 'margin:24px 0' }, plano.passos.map((p, i) =>
        h('div', { class: 'unidade-linha' }, h('span', { class: 'n' }, i + 1), h('div', {}, h('div', { style: 'font-weight:560' }, p.titulo), h('div', { class: 'pequeno sub' }, p.detalhe)), h('span', { class: 'pct' }, `${Math.max(1, Math.round(p.min))} min`)))),
      h('button', { class: 'btn primario bloco', type: 'button', onclick: iniciar }, 'Começar', icone('seta', 18)),
    );
    teclas({ Enter: iniciar });
  };

  const inicio = Date.now();
  const res = { cards: 0, cardsCertos: 0, ex: 0, exCertos: 0 };
  let k = 0;

  const topo = h('div', {});
  const area = h('div', {});
  const barraPassos = h('div', { class: 'passos' });
  const titulo = h('div', { class: 'titulo' });

  function desenharTopo(p = 0) {
    barraPassos.replaceChildren(...plano.passos.map((_, i) => {
      const el = h('i', { class: i < k ? 'feito' : i === k ? 'atual' : '' });
      if (i === k) el.style.setProperty('--p', p);
      return el;
    }));
  }

  function iniciar() {
    limpar();
    const sair = h('button', { class: 'btn-icone', type: 'button', 'aria-label': 'Sair da lição', onclick: () => { if (confirm('Sair da lição? O que você já fez fica salvo.')) location.hash = '#/'; } }, icone('x', 18));
    topo.replaceChildren(h('div', { class: 'topo-sessao' }, sair, titulo), barraPassos);
    view.replaceChildren(topo, area);
    passo();
  }

  function passo() {
    parar();
    if (k >= plano.passos.length) return concluir();
    const p = plano.passos[k];
    titulo.textContent = `${p.titulo} · ${k + 1} de ${plano.passos.length}`;
    desenharTopo(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const avancar = () => { k++; passo(); };
    const prog = (x) => desenharTopo(x);
    const registrar = (r, tipo) => { if (tipo === 'cards') { res.cards += r.total; res.cardsCertos += r.certos; } else { res.ex += r.total; res.exCertos += r.certos; } };
    area.classList.remove('view'); void area.offsetWidth; area.classList.add('view');

    if (p.id === 'revisao') sessaoCards(area, plano.revisao, { aoProgresso: prog, onFim: (r) => { registrar(r, 'cards'); avancar(); } });
    else if (p.id === 'gramatica') telaGramatica(area, plano.gramatica, () => { limpar(); avancar(); });
    else if (p.id === 'novos') {
      plano.novos.forEach(c => P.introduzirCard(c.id));
      sessaoCards(area, plano.novos, { novos: true, aoProgresso: prog, onFim: (r) => { registrar(r, 'cards'); avancar(); } });
    }
    else if (p.id === 'exercicios') sessaoExercicios(area, plano.exercicios, { nivel: P.E.nivel, aoProgresso: prog, onFim: (r) => { registrar(r, 'ex'); avancar(); } });
    else if (p.id === 'texto') telaTexto(area, { ...plano.texto, unidade: plano.u.id }, (r) => { registrar(r, 'ex'); avancar(); });
    else if (p.id === 'repetir') telaRepetir(area, plano.repetir, () => avancar(), { esconder: P.E.nivel >= 3 });
  }

  function concluir() {
    const minutos = Math.max(1, Math.round((Date.now() - inicio) / 60000));
    const totalItens = res.cards + res.ex;
    const acerto = totalItens ? (res.cardsCertos + res.exCertos) / totalItens : 1;
    const seqAntes = P.sequencia();
    const primeiraHoje = !P.estudouHoje();
    P.marcarEstudo(minutos);
    if (plano.gramatica) P.E.gramatica[plano.u.id] = plano.idxG + 1;
    const nivel = P.registrarLicao({ data: hoje(), unidade: plano.u.id, acerto: Math.round(acerto * 100) / 100, minutos, cards: res.cards, exercicios: res.ex });
    const avancou = verificarAvanco(C);
    P.salvar();
    const seq = P.sequencia();

    const check = h('div', { class: 'grande-check' });
    check.innerHTML = '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    const num = (v, rot, sufixo = '') => { const b = h('b', {}, '0' + sufixo); contar(b, v, sufixo); return h('div', {}, b, h('span', {}, rot)); };
    view.replaceChildren(h('div', { class: 'fim' },
      check,
      h('h1', { class: 'de', style: 'font-weight:500;font-size:34px' }, acerto >= 0.85 ? 'Sehr gut!' : acerto >= 0.6 ? 'Gut gemacht!' : 'Weiter so!'),
      h('p', { class: 'sub' }, acerto >= 0.85 ? 'Muito bem!' : acerto >= 0.6 ? 'Bom trabalho!' : 'Continue assim: errar faz parte.'),
      h('div', { class: 'numeros' },
        num(seq, primeiraHoje && seq > seqAntes ? 'dias seguidos ↑' : 'dias seguidos'),
        num(Math.round(acerto * 100), 'acertos', '%'),
        num(minutos, 'minutos')),
      nivel.depois !== nivel.antes ? h('p', {}, `Nível ajustado: ${P.NOMES_NIVEL[nivel.antes]} → ${P.NOMES_NIVEL[nivel.depois]}`) : null,
      avancou ? h('div', { class: 'dica', style: 'text-align:left' }, icone('check', 20), h('div', {}, `Unidade concluída! Próxima: ${avancou.titulo}.`)) : null,
      h('div', { class: 'linha-botoes', style: 'justify-content:center;margin-top:26px' },
        h('a', { class: 'btn primario', href: '#/' }, 'Voltar ao início'),
        h('a', { class: 'btn', href: '#/praticar' }, 'Praticar mais')),
    ));
    if (primeiraHoje) setTimeout(() => toast(`${seq} ${seq === 1 ? 'dia' : 'dias'} seguidos. Bis morgen!`), 900);
  }

  intro();
}

function contar(el, alvo, sufixo) {
  const t0 = performance.now(), dur = 900;
  const passo = (t) => {
    const x = Math.min(1, (t - t0) / dur);
    el.textContent = Math.round(alvo * (1 - Math.pow(1 - x, 3))) + sufixo;
    if (x < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

// Avança de unidade quando todos os cards foram vistos e o acerto nos exercícios é bom.
export function verificarAvanco(C) {
  const u = unidadeAtual(C);
  const todosVistos = u.cards.every(c => P.E.cards[c.id]);
  const st = P.E.exercicios[u.id];
  if (todosVistos && st && st.t >= 10 && st.c / st.t >= 0.7) {
    const prox = C.unidades.find(x => x.disponivel && x.numero > u.numero);
    if (prox) { P.E.unidadeAtual = prox.id; P.salvar(); return prox; }
  }
  return null;
}
