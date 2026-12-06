// Alemão Diário — navegação e telas principais.
import { h, icone, limpar, teclas, barra, etiquetaGenero, legendaGeneros, embaralhar, toast } from './ui.js';
import { carregarConteudo } from './conteudo.js';
import { botoesAudio, parar, temVozAlema, pararMicrofone } from './audio.js';
import * as P from './progresso.js';
import * as srs from './srs.js';
import { hoje, somarDias, dataCurta, paraData } from './datas.js';
import { sessaoCards, versoCard } from './cards.js';
import { sessaoExercicios, selecionarExercicios, ditadoDeCard, ordenarDeCard, podeOrdenar } from './exercicios.js';
import { telaLicao, unidadeAtual, progressoUnidade, montarPlano, telaTexto, telaRepetir, telaGramatica } from './licao.js';
import { telaEscrever, CATEGORIAS } from './escrita.js';
import { exportarProgresso, exportarTextos, importarProgresso } from './sincronizar.js';
import { telaVoz } from './voz.js';

let C = null;

const NAV = [
  { rota: '', nome: 'Início', ic: 'inicio' },
  { rota: 'licao', nome: 'Lição', ic: 'licao' },
  { rota: 'cards', nome: 'Cards', ic: 'cards' },
  { rota: 'praticar', nome: 'Praticar', ic: 'praticar' },
  { rota: 'escrever', nome: 'Escrever', ic: 'escrever' },
  { rota: 'noticias', nome: 'Notícias', ic: 'noticias' },
  { rota: 'progresso', nome: 'Progresso', ic: 'progresso' },
];

function desenharNav(rotaAtual) {
  const nav = document.getElementById('nav');
  const vencidos = C ? P.contagemCards(C.porId).vencidos : 0;
  nav.replaceChildren(
    h('a', { class: 'marca', href: '#/' }, h('span', { class: 'logo-mark' }, 'ä'), 'Alemão Diário'),
    ...NAV.map(n => h('a', { class: 'item' + (rotaAtual === n.rota || (n.rota === 'noticias' && rotaAtual === 'noticia') || (n.rota === 'progresso' && rotaAtual === 'voz') ? ' ativo' : ''), href: '#/' + n.rota, 'aria-label': n.nome },
      icone(n.ic, 21), h('span', {}, n.nome),
      n.rota === 'cards' && vencidos ? h('span', { class: 'badge-n' }, vencidos > 99 ? '99+' : vencidos) : null)),
    h('div', { class: 'rodape-nav' }, `${P.sequencia()} ${P.sequencia() === 1 ? 'dia seguido' : 'dias seguidos'}`),
  );
}

const ROTAS = {
  '': telaInicio,
  licao: telaLicao,
  cards: telaCards,
  praticar: telaPraticar,
  escrever: telaEscrever,
  noticias: telaNoticias,
  noticia: telaNoticia,
  progresso: telaProgresso,
  voz: telaVoz,
};

async function render() {
  limpar(); parar(); pararMicrofone();
  const [rota = '', ...params] = location.hash.replace(/^#\/?/, '').split('/');
  const fn = ROTAS[rota] || telaInicio;
  desenharNav(rota);
  const main = document.getElementById('main');
  const view = h('div', { class: 'view' });
  main.replaceChildren(view);
  window.scrollTo(0, 0);
  try { await fn(view, params.map(decodeURIComponent), C); }
  catch (e) { console.error(e); view.replaceChildren(h('h1', {}, 'Ops!'), h('p', { class: 'sub' }, String(e.message || e))); }
}

async function iniciar() {
  try {
    C = await carregarConteudo();
  } catch (e) {
    const local = location.protocol === 'file:';
    document.getElementById('main').replaceChildren(h('div', { class: 'view' },
      h('h1', {}, 'Não consegui carregar as lições'),
      h('p', { class: 'sub' }, local
        ? 'Você abriu o arquivo direto do Finder. O navegador bloqueia a leitura dos arquivos de conteúdo nesse modo. Dê dois cliques em “abrir-site.command”, na pasta do projeto.'
        : 'Verifique sua conexão e recarregue a página.'),
      h('p', { class: 'pequeno sub' }, String(e.message || e))));
    return;
  }
  window.addEventListener('hashchange', render);
  render();
}

// ================= INÍCIO =================
function saudacaoAlema() {
  const hr = new Date().getHours();
  if (hr < 5) return ['Gute Nacht', 'Boa noite (e vá dormir!)'];
  if (hr < 11) return ['Guten Morgen', 'Bom dia'];
  if (hr < 18) return ['Guten Tag', 'Boa tarde'];
  return ['Guten Abend', 'Boa noite'];
}

function semana() {
  const nomes = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const set = new Set(P.E.dias);
  const el = h('div', { class: 'semana' });
  for (let i = 6; i >= 0; i--) {
    const d = somarDias(hoje(), -i);
    const on = set.has(d);
    const bola = h('i', { class: (on ? 'on' : '') + (i === 0 ? ' hoje' : '') });
    if (on) bola.style.animationDelay = (6 - i) * 60 + 'ms';
    el.append(h('span', { title: dataCurta(d) }, bola, nomes[paraData(d).getDay()]));
  }
  return el;
}

function telaInicio(view) {
  const [sd, sdPt] = saudacaoAlema();
  const seq = P.sequencia();
  const plano = montarPlano(C);
  const cont = P.contagemCards(C.porId);
  const feita = P.licaoDeHoje().length > 0;
  const u = plano.u;

  const frasesVistas = C.cards.filter(c => P.E.cards[c.id]);
  const fonte = frasesVistas.length ? frasesVistas : u.cards;
  const idx = Math.abs([...hoje()].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7)) % Math.max(1, fonte.length);
  const fraseDia = fonte[idx];

  view.append(
    h('div', { class: 'saudacao' },
      h('div', {}, h('h1', {}, sd + '!'), h('div', { class: 'sub' }, sdPt + ' · ' + new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))),
      h('div', { class: 'sequencia' }, h('div', { class: 'num' }, icone('chama', 30), String(seq)), h('div', { class: 'pequeno sub' }, seq === 1 ? 'dia seguido' : 'dias seguidos'), semana())),

    h('a', { class: 'painel clicavel licao-cta' + (feita ? ' feita' : ''), href: '#/licao' },
      h('span', { class: 'decor', 'aria-hidden': 'true' }, 'ß'),
      h('div', { class: 'eyebrow' }, feita ? 'Lição de hoje concluída' : 'Lição do dia'),
      h('h2', {}, feita ? 'Quer fazer mais uma?' : `Unidade ${u.numero}: ${u.titulo}`),
      h('div', { class: 'meta' },
        h('span', {}, icone('relogio', 16), `~${Math.max(10, plano.minutos)} min`),
        plano.revisao.length ? h('span', {}, icone('cards', 16), `${plano.revisao.length} para revisar`) : null,
        plano.novos.length ? h('span', {}, icone('mais', 16), `${plano.novos.length} frases novas`) : null),
      h('span', { class: 'btn primario' }, feita ? 'Mais uma lição' : 'Começar', icone('seta', 18))),

    h('div', { class: 'grade g3', style: 'margin-top:14px' },
      h('a', { class: 'painel clicavel stat', href: '#/cards' }, h('div', { class: 'valor' }, cont.vencidos), h('div', { class: 'rotulo' }, 'para revisar')),
      h('div', { class: 'painel stat' }, h('div', { class: 'valor' }, cont.vistos), h('div', { class: 'rotulo' }, 'frases vistas')),
      h('div', { class: 'painel stat' }, h('div', { class: 'valor' }, cont.dominados), h('div', { class: 'rotulo' }, 'dominadas'))),

    fraseDia ? h('div', { class: 'secao' },
      h('div', { class: 'eyebrow' }, 'Frase do dia'),
      h('div', { class: 'painel frase-dia' },
        h('div', {}, h('div', { class: 'de-medio' }, fraseDia.de), h('div', { class: 'sub pequeno' }, fraseDia.pt)),
        botoesAudio(fraseDia.de))) : null,

    h('div', { class: 'secao' },
      h('div', { class: 'eyebrow' }, C.curso.titulo),
      h('div', { class: 'painel', style: 'padding:6px 22px' }, C.unidades.map(x => {
        const pct = progressoUnidade(x);
        const atual = x.id === u.id;
        return h('div', { class: 'unidade-linha' + (x.disponivel ? '' : ' bloqueada') + (atual ? ' atual' : '') },
          h('span', { class: 'n' }, String(x.numero).padStart(2, '0')),
          h('div', {}, h('div', {}, x.titulo, atual ? h('span', { class: 'tag forte', style: 'margin-left:8px' }, 'agora') : null),
            x.disponivel ? barra(pct * 100) : h('div', { class: 'pequeno' }, 'em breve, pela rotina diária')),
          h('span', { class: 'pct' }, x.disponivel ? Math.round(pct * 100) + '%' : ''));
      }))),

    h('p', { class: 'pequeno sub secao' }, !temVozAlema() ? 'O áudio não está em alemão? ' : 'Voz robótica? ', h('a', { href: '#/voz' }, 'Troque a voz do site'), ' (grátis).'),
  );
}

// ================= CARDS =================
function telaCards(view, params) {
  const vencidos = P.cardsVencidos(C.porId);
  const cont = P.contagemCards(C.porId);

  const iniciarSessao = (lista, titulo, agendar = true) => {
    limpar();
    const area = h('div');
    const b = h('div', { class: 'passos' }, h('i', { class: 'atual' }));
    const sair = h('a', { class: 'btn-icone', href: '#/cards', 'aria-label': 'Sair' }, icone('x', 18));
    view.replaceChildren(h('div', { class: 'topo-sessao' }, sair, h('div', { class: 'titulo' }, titulo)), b, area);
    sessaoCards(area, lista, {
      agendar,
      aoProgresso: (p) => b.firstChild.style.setProperty('--p', p),
      onFim: (r) => {
        if (agendar) P.marcarEstudo(Math.ceil(r.total * 0.3));
        view.replaceChildren(h('div', { class: 'fim' },
          h('div', { class: 'grande-check', html: '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' }),
          h('h1', { class: 'de', style: 'font-weight:500' }, 'Fertig!'),
          h('p', { class: 'sub' }, `${r.total} cards · ${r.certos} de primeira`),
          h('div', { class: 'linha-botoes', style: 'justify-content:center;margin-top:20px' }, h('a', { class: 'btn primario', href: '#/' }, 'Início'), h('button', { class: 'btn', onclick: render }, 'Voltar aos cards'))));
        desenharNav('cards');
      },
    });
  };

  const vistos = C.cards.filter(c => P.E.cards[c.id]);
  view.append(
    h('div', { class: 'eyebrow' }, 'Repetição espaçada'),
    h('h1', {}, 'Cards'),
    h('p', { class: 'sub' }, 'Cada frase volta no momento certo: antes de você esquecer.'),
    h('div', { class: 'painel', style: 'margin:22px 0;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap' },
      h('div', {}, h('div', { style: 'font-size:34px;font-weight:680;letter-spacing:-.03em' }, vencidos.length), h('div', { class: 'sub pequeno' }, vencidos.length === 1 ? 'card para revisar hoje' : 'cards para revisar hoje')),
      vencidos.length
        ? h('button', { class: 'btn primario', onclick: () => iniciarSessao(vencidos, 'Revisão de hoje') }, 'Revisar agora', icone('seta', 18))
        : h('button', { class: 'btn', disabled: !vistos.length, onclick: () => iniciarSessao(embaralhar(vistos).slice(0, 12), 'Treino extra (não muda a agenda)', false) }, 'Treino extra')),
    !vencidos.length && !vistos.length ? h('p', { class: 'sub' }, 'Você ainda não viu nenhuma frase. Comece pela lição do dia: ela apresenta as frases novas.') : null,
    h('div', { class: 'grade g3' },
      h('div', { class: 'painel stat' }, h('div', { class: 'valor' }, cont.vistos), h('div', { class: 'rotulo' }, 'vistas')),
      h('div', { class: 'painel stat' }, h('div', { class: 'valor' }, cont.vistos - cont.dominados), h('div', { class: 'rotulo' }, 'aprendendo')),
      h('div', { class: 'painel stat' }, h('div', { class: 'valor' }, cont.dominados), h('div', { class: 'rotulo' }, 'dominadas (21+ dias)'))),
    h('p', { class: 'pequeno sub', style: 'margin-top:14px' }, 'Atalhos: ', h('kbd', {}, 'espaço'), ' vira · ', h('kbd', {}, '1'), ' de novo · ', h('kbd', {}, '2'), ' difícil · ', h('kbd', {}, '3'), ' bom · ', h('kbd', {}, '4'), ' fácil'),
  );

  // Lista de todas as frases
  const busca = h('input', { class: 'busca', placeholder: 'Buscar frase em alemão ou português…', type: 'search' });
  const lista = h('div', { class: 'lista-cards' });
  const filtro = h('div', { class: 'linha-botoes', style: 'margin:12px 0' });
  let unidadeFiltro = 'todas';
  const grupos = [{ id: 'todas', nome: 'Todas' }, ...C.unidades.filter(u => u.disponivel).map(u => ({ id: u.id, nome: `U${u.numero}` })), ...(C.cardsExtras.length ? [{ id: 'extra', nome: 'Extras' }] : []), { id: 'noticias', nome: 'Notícias' }];
  const desenharFiltro = () => filtro.replaceChildren(...grupos.map(g => h('button', { class: 'btn peq' + (g.id === unidadeFiltro ? ' primario' : ''), onclick: () => { unidadeFiltro = g.id; desenharFiltro(); desenharLista(); } }, g.nome)));
  const desenharLista = () => {
    const q = busca.value.trim().toLowerCase();
    const itens = C.cards.filter(c => (unidadeFiltro === 'todas' || c.unidade === unidadeFiltro) && (!q || c.de.toLowerCase().includes(q) || c.pt.toLowerCase().includes(q)));
    lista.replaceChildren(...itens.slice(0, 200).map(c => {
      const st = P.E.cards[c.id];
      const estado = !st ? 'nova' : srs.dominado(st) ? 'dominada' : `revisar ${st.due === hoje() || st.due < hoje() ? 'hoje' : dataCurta(st.due)}`;
      const detalhe = h('div', { style: 'display:none;grid-column:1/-1' }, ...versoCard(c));
      const linha = h('div', { class: 'item-card' },
        h('div', { style: 'cursor:pointer', onclick: () => { detalhe.style.display = detalhe.style.display === 'none' ? 'block' : 'none'; } },
          h('div', { class: 'de', style: 'font-size:18px' }, c.de, h('span', { class: 'estado-card' }, estado)), h('div', { class: 'pt' }, c.pt)),
        botoesAudio(c.de, { comLento: false }), detalhe);
      return linha;
    }), itens.length ? '' : h('div', { class: 'vazio' }, 'Nada encontrado.'));
  };
  busca.addEventListener('input', desenharLista);
  desenharFiltro(); desenharLista();
  view.append(h('div', { class: 'secao' }, h('h2', {}, 'Todas as frases'), legendaGeneros(), h('div', { style: 'height:12px' }), busca, filtro, lista));
}

// ================= PRATICAR =================
function telaPraticar(view, params) {
  const modo = params[0];
  const disponiveis = C.unidades.filter(u => u.disponivel);
  const vistos = C.cards.filter(c => P.E.cards[c.id]);
  const baseCards = vistos.length >= 5 ? vistos : unidadeAtual(C).cards;

  const rodar = (titulo, lista, comoRodar = 'ex') => {
    const area = h('div');
    const b = h('div', { class: 'passos' }, h('i', { class: 'atual' }));
    view.replaceChildren(h('div', { class: 'topo-sessao' }, h('a', { class: 'btn-icone', href: '#/praticar', 'aria-label': 'Sair' }, icone('x', 18)), h('div', { class: 'titulo' }, titulo)), b, area);
    const fim = (r) => {
      P.marcarEstudo(Math.ceil(lista.length * 0.7));
      view.replaceChildren(h('div', { class: 'fim' },
        h('div', { class: 'grande-check', html: '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' }),
        h('h1', { class: 'de', style: 'font-weight:500' }, 'Gut gemacht!'),
        r?.total ? h('p', { class: 'sub' }, `${r.certos} de ${r.total} certos`) : null,
        h('div', { class: 'linha-botoes', style: 'justify-content:center;margin-top:20px' }, h('button', { class: 'btn primario', onclick: () => render() }, 'Praticar de novo'), h('a', { class: 'btn', href: '#/' }, 'Início'))));
    };
    if (comoRodar === 'repetir') telaRepetir(area, lista, fim);
    else sessaoExercicios(area, lista, { nivel: P.E.nivel, aoProgresso: (p) => b.firstChild.style.setProperty('--p', p), onFim: fim });
  };

  const todosEx = disponiveis.flatMap(u => u.exercicios);
  const MODOS = [
    { id: 'misturado', ic: 'praticar', nome: 'Montar frases (misturado)', desc: '10 exercícios de todos os tipos', run: () => rodar('Montar frases', selecionarExercicios(todosEx, 10)) },
    { id: 'ordenar', ic: 'frase', nome: 'Ordenar palavras', desc: 'Treine o verbo na 2ª posição', run: () => rodar('Ordenar palavras', embaralhar([...todosEx.filter(e => e.tipo === 'ordenar'), ...baseCards.filter(podeOrdenar).map(ordenarDeCard)]).slice(0, 10)) },
    { id: 'transformar', ic: 'repetir', nome: 'Transformar frases', desc: 'Afirmativa → pergunta → negativa', run: () => rodar('Transformar frases', selecionarExercicios(todosEx.filter(e => e.tipo === 'transformar'), 8)) },
    { id: 'traduzir', ic: 'troca', nome: 'Traduzir', desc: 'Do português para o alemão', run: () => rodar('Traduzir', selecionarExercicios(todosEx.filter(e => e.tipo === 'traduzir'), 8)) },
    { id: 'ditado', ic: 'ouvido', nome: 'Ditado', desc: 'Ouça e escreva o que entendeu', run: () => rodar('Ditado', embaralhar(baseCards).slice(0, 8).map(ditadoDeCard)) },
    { id: 'repetir', ic: 'mic', nome: 'Ouvir e repetir', desc: 'Pronúncia, com o microfone se o navegador permitir', run: () => rodar('Ouvir e repetir', embaralhar(baseCards).slice(0, 6), 'repetir') },
  ];

  if (modo) {
    const m = MODOS.find(x => x.id === modo);
    if (m) return m.run();
    const u = C.unidade(modo);
    if (u) return rodar(`Unidade ${u.numero}`, selecionarExercicios(u.exercicios, 10));
  }

  view.append(
    h('div', { class: 'eyebrow' }, 'Treino livre'),
    h('h1', {}, 'Praticar'),
    h('p', { class: 'sub' }, 'Exercícios curtos para fazer quando quiser, além da lição do dia.'),
    h('div', { class: 'grade g2', style: 'margin-top:22px' }, MODOS.map(m =>
      h('a', { class: 'painel clicavel', href: '#/praticar/' + m.id },
        icone(m.ic, 24), h('h3', { style: 'margin-top:12px' }, m.nome), h('div', { class: 'pequeno sub' }, m.desc)))),
    h('div', { class: 'secao' }, h('h2', {}, 'Por unidade'),
      h('div', { class: 'painel', style: 'padding:6px 22px' }, disponiveis.map(u => {
        const st = P.E.exercicios[u.id];
        return h('a', { class: 'unidade-linha', href: '#/praticar/' + u.id, style: 'text-decoration:none' },
          h('span', { class: 'n' }, String(u.numero).padStart(2, '0')),
          h('div', {}, u.titulo, h('div', { class: 'pequeno sub' }, `${u.exercicios.length} exercícios` + (st ? ` · ${Math.round(100 * st.c / st.t)}% de acerto` : ''))),
          icone('seta', 18));
      }))),
    h('div', { class: 'secao' }, h('h2', {}, 'Rever gramática'),
      h('div', { class: 'painel', style: 'padding:6px 22px' }, disponiveis.flatMap(u => u.gramatica.map((g, i) =>
        h('a', { class: 'unidade-linha', href: `#/praticar/g/${u.id}/${i}`, style: 'text-decoration:none' },
          h('span', { class: 'n' }, `${u.numero}.${i + 1}`), h('div', {}, g.titulo), icone('seta', 18)))))),
    h('div', { class: 'secao' }, h('h2', {}, 'Textos'),
      h('div', { class: 'painel', style: 'padding:6px 22px' }, disponiveis.filter(u => u.texto).map(u =>
        h('a', { class: 'unidade-linha', href: `#/praticar/t/${u.id}`, style: 'text-decoration:none' },
          h('span', { class: 'n' }, String(u.numero).padStart(2, '0')), h('div', {}, h('span', { class: 'de' }, u.texto.titulo), h('div', { class: 'pequeno sub' }, u.texto.titulo_pt)), icone('seta', 18))))),
  );
}

// Rotas internas de "praticar": gramática e textos
const _praticar = telaPraticar;
ROTAS.praticar = (view, params) => {
  if (params[0] === 'g') {
    const u = C.unidade(params[1]); const g = u?.gramatica[+params[2]];
    if (g) { view.append(h('a', { class: 'btn fantasma peq', href: '#/praticar', style: 'margin-bottom:16px' }, icone('voltar', 16), 'Praticar')); const a = h('div'); view.append(a); telaGramatica(a, g); return; }
  }
  if (params[0] === 't') {
    const u = C.unidade(params[1]);
    if (u?.texto) { view.append(h('a', { class: 'btn fantasma peq', href: '#/praticar', style: 'margin-bottom:16px' }, icone('voltar', 16), 'Praticar')); const a = h('div'); view.append(a); telaTexto(a, { ...u.texto, unidade: u.id }, () => { location.hash = '#/praticar'; }); return; }
  }
  return _praticar(view, params);
};


// ================= NOTÍCIAS =================
function telaNoticias(view) {
  view.append(
    h('div', { class: 'eyebrow' }, 'Alemão fácil'),
    h('h1', {}, 'Notícias'),
    h('p', { class: 'sub' }, 'Política, geopolítica e atualidades, adaptadas ao nível A1/A2, com glossário e perguntas.'),
  );
  if (!C.noticias.length) { view.append(h('div', { class: 'vazio' }, icone('noticias', 28), 'Nenhuma notícia ainda. A rotina diária vai trazer as primeiras.')); return; }
  view.append(h('div', { style: 'margin-top:22px' }, C.noticias.map(n => {
    const lida = P.E.noticiasLidas.includes(n.id);
    return h('a', { class: 'painel clicavel noticia-item', href: '#/noticia/' + encodeURIComponent(n.id) },
      h('div', { class: 'linha-botoes', style: 'gap:6px' }, h('span', { class: 'tag forte' }, n.nivel), h('span', { class: 'tag' }, n.tema), n.exemplo ? h('span', { class: 'tag' }, 'exemplo') : null, lida ? h('span', { class: 'tag' }, 'lida') : null, h('span', { class: 'pequeno sub', style: 'margin-left:auto' }, dataCurta(n.data))),
      h('h3', { class: 'de' }, n.titulo), h('div', { class: 'pequeno sub' }, n.titulo_pt));
  })));
}

function telaNoticia(view, [id]) {
  const n = C.noticias.find(x => x.id === id);
  if (!n) { location.hash = '#/noticias'; return; }
  const corpo = h('div');
  const traduzir = h('button', { class: 'btn fantasma', onclick: () => corpo.classList.toggle('mostrar-pt') }, icone('olho', 18), 'Tradução');
  const textoTodo = n.paragrafos.map(p => p.de).join(' ');
  corpo.append(
    h('a', { class: 'btn fantasma peq', href: '#/noticias', style: 'margin-bottom:16px' }, icone('voltar', 16), 'Notícias'),
    h('div', { class: 'linha-botoes', style: 'gap:6px;margin-bottom:10px' }, h('span', { class: 'tag forte' }, n.nivel), h('span', { class: 'tag' }, n.tema), h('span', { class: 'pequeno sub' }, dataCurta(n.data))),
    h('h1', { class: 'de', style: 'font-weight:500' }, n.titulo),
    h('p', { class: 'sub' }, n.titulo_pt),
    h('div', { class: 'linha-botoes', style: 'margin:16px 0' }, botoesAudio(textoTodo), traduzir),
    ...n.paragrafos.map(p => h('div', { class: 'paragrafo' }, h('div', {}, h('div', { class: 'de' }, p.de), h('div', { class: 'pt' }, p.pt)), botoesAudio(p.de, { comLento: false }))),
  );
  if (n.glossario?.length) corpo.append(h('div', { class: 'secao' }, h('h2', {}, 'Glossário'),
    h('div', { class: 'glossario' }, n.glossario.map(g => h('div', {}, etiquetaGenero(g.art), h('span', { class: 'de', style: 'font-size:17px' }, g.de), h('span', { class: 'sub pequeno' }, (g.pl ? `pl. ${g.pl} · ` : '') + g.pt))))));
  const perguntas = h('div', { class: 'secao' });
  if (n.perguntas?.length) {
    const a = h('div'); perguntas.append(a);
    telaTexto(a, { titulo: '', linhas: [], perguntas: n.perguntas, unidade: 'noticias' }, null);
    a.querySelector('.eyebrow')?.remove(); a.querySelector('h1')?.remove(); a.querySelector('.linha-botoes')?.remove();
  }
  corpo.append(perguntas);
  const novos = (n.cards || []).filter(c => !P.E.cards[c.id]);
  if (n.cards?.length) {
    const bt = h('button', { class: 'btn primario', disabled: !novos.length }, icone('mais', 18), novos.length ? `Adicionar ${novos.length} frases aos cards` : 'Frases já estão nos seus cards');
    bt.onclick = () => { novos.forEach(c => P.introduzirCard(c.id)); bt.disabled = true; bt.lastChild.textContent = 'Adicionadas!'; toast('Frases adicionadas à revisão de hoje'); desenharNav('noticia'); };
    corpo.append(h('div', { class: 'secao' }, h('h2', {}, 'Frases para os cards'),
      h('div', { class: 'lista-cards' }, n.cards.map(c => h('div', { class: 'item-card' }, h('div', {}, h('div', { class: 'de', style: 'font-size:18px' }, c.de), h('div', { class: 'pt' }, c.pt)), botoesAudio(c.de, { comLento: false })))),
      h('div', { style: 'margin-top:16px' }, bt)));
  }
  corpo.append(h('p', { class: 'secao pequeno sub' }, 'Fonte: ', h('a', { href: n.fonte.url, target: '_blank', rel: 'noopener' }, n.fonte.nome, ' ', icone('externo', 13))));
  view.append(corpo);
  if (!P.E.noticiasLidas.includes(n.id)) { P.E.noticiasLidas.push(n.id); P.salvar(); }
}

// ================= PROGRESSO =================
function telaProgresso(view) {
  const cont = P.contagemCards(C.porId);
  const totalEx = Object.values(P.E.exercicios).reduce((s, x) => ({ t: s.t + x.t, c: s.c + x.c }), { t: 0, c: 0 });
  const minutosTotal = Object.values(P.E.minutos).reduce((a, b) => a + b, 0);

  // Mapa de 18 semanas
  const mapa = h('div', { class: 'mapa' });
  const fimSemana = somarDias(hoje(), 6 - paraData(hoje()).getDay());
  const inicioMapa = somarDias(fimSemana, -18 * 7 + 1);
  for (let i = 0; i < 18 * 7; i++) {
    const d = somarDias(inicioMapa, i);
    const m = P.E.minutos[d] || (P.E.dias.includes(d) ? 1 : 0);
    const nivel = d > hoje() ? 'futuro' : m === 0 ? '' : m < 10 ? 'n1' : m < 20 ? 'n2' : 'n3';
    mapa.append(h('i', { class: nivel, title: `${dataCurta(d)}: ${m} min` }));
  }

  requestAnimationFrame(() => { mapa.scrollLeft = mapa.scrollWidth; });
  const erros = P.errosFrequentes();
  const errosEscrita = Object.entries(P.E.escrita || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
  view.append(
    h('div', { class: 'eyebrow' }, 'Sua evolução'),
    h('h1', {}, 'Progresso'),
    h('div', { class: 'grade g3', style: 'margin-top:22px' },
      h('div', { class: 'painel stat' }, h('div', { class: 'valor' }, P.sequencia()), h('div', { class: 'rotulo' }, 'dias seguidos')),
      h('div', { class: 'painel stat' }, h('div', { class: 'valor' }, P.maiorSequencia()), h('div', { class: 'rotulo' }, 'maior sequência')),
      h('div', { class: 'painel stat' }, h('div', { class: 'valor' }, new Set(P.E.dias).size), h('div', { class: 'rotulo' }, 'dias de estudo'))),
    h('div', { class: 'grade g3', style: 'margin-top:14px' },
      h('div', { class: 'painel stat' }, h('div', { class: 'valor' }, cont.dominados), h('div', { class: 'rotulo' }, `dominadas de ${cont.vistos}`)),
      h('div', { class: 'painel stat' }, h('div', { class: 'valor' }, totalEx.t ? Math.round(100 * totalEx.c / totalEx.t) + '%' : '—'), h('div', { class: 'rotulo' }, `acerto em ${totalEx.t} exercícios`)),
      h('div', { class: 'painel stat' }, h('div', { class: 'valor' }, minutosTotal), h('div', { class: 'rotulo' }, 'minutos no total'))),

    h('div', { class: 'secao' }, h('h2', {}, 'Calendário'), h('div', { class: 'painel' }, mapa,
      h('div', { class: 'legenda-g', style: 'margin-top:12px' }, 'menos', ...['', 'n1', 'n2', 'n3'].map(c => h('span', { class: 'mapa', style: 'display:inline-grid;grid-template-rows:13px' }, h('i', { class: c }))), 'mais'))),

    h('div', { class: 'secao' }, h('h2', {}, 'Evolução por unidade'), h('div', { class: 'painel', style: 'padding:6px 22px' },
      C.unidades.filter(u => u.disponivel).map(u => {
        const pct = progressoUnidade(u); const st = P.E.exercicios[u.id];
        const vistos = u.cards.filter(c => P.E.cards[c.id]).length;
        return h('div', { class: 'unidade-linha' }, h('span', { class: 'n' }, String(u.numero).padStart(2, '0')),
          h('div', {}, u.titulo, h('div', { class: 'pequeno sub' }, `${vistos}/${u.cards.length} frases` + (st ? ` · ${Math.round(100 * st.c / st.t)}% nos exercícios` : '')), barra(pct * 100)),
          h('span', { class: 'pct' }, Math.round(pct * 100) + '%'));
      }))),

    h('div', { class: 'secao' }, h('h2', {}, 'Erros mais frequentes'),
      erros.length ? h('div', { class: 'painel', style: 'padding:6px 22px' }, erros.map(e =>
        h('div', { class: 'erro-linha' }, h('span', {}, C.temas[e.tema] || e.tema), barra(e.taxa * 100), h('span', {}, `${e.erros}/${e.total}`))))
        : h('p', { class: 'sub' }, 'Ainda não há dados suficientes. Faça alguns exercícios!')),

    h('div', { class: 'secao' }, h('h2', {}, 'Dificuldade'),
      h('div', { class: 'painel' }, h('p', {}, `Nível atual: `, h('b', {}, P.NOMES_NIVEL[P.E.nivel])),
        h('p', { class: 'pequeno sub', style: 'margin:0' }, 'O nível se ajusta sozinho: acertando 85% ou mais, as lições trazem mais frases novas e exercícios; abaixo de 60%, ficam mais leves.'))),

    errosEscrita.length ? h('div', { class: 'secao' }, h('h2', {}, 'Erros mais frequentes na escrita'),
      h('div', { class: 'painel', style: 'padding:6px 22px' }, errosEscrita.map(([c, n]) =>
        h('div', { class: 'erro-linha' }, h('span', {}, CATEGORIAS[c]?.nome || c), barra(100 * n / errosEscrita[0][1]), h('span', {}, n))))) : null,

    h('div', { class: 'secao' }, h('h2', {}, 'Voz do site'),
      h('div', { class: 'painel' }, h('p', { style: 'margin-top:0' }, 'Escolha uma voz alemã mais natural e o ritmo da fala.'),
        h('a', { class: 'btn peq', href: '#/voz' }, icone('som', 16), 'Escolher voz'))),

    secaoSincronizar(),
  );
}

function secaoSincronizar() {
  const arquivo = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none' });
  let modo = 'juntar';
  arquivo.onchange = async () => {
    const f = arquivo.files[0]; arquivo.value = '';
    if (!f) return;
    if (modo === 'substituir' && !confirm('Substituir TODO o progresso deste aparelho pelo do arquivo? Isso não pode ser desfeito.')) return;
    try {
      await importarProgresso(f, modo);
      toast(modo === 'juntar' ? 'Progresso juntado com sucesso' : 'Progresso substituído');
      render();
    } catch (e) { alert(e.message); }
  };
  const escolher = (m) => { modo = m; arquivo.click(); };
  const exp = async (fn, msg) => { const r = await fn(); if (r !== 'cancelado') toast(msg); };

  return h('div', { class: 'secao' },
    h('h2', {}, 'Levar o progresso para outro aparelho'),
    h('div', { class: 'painel' },
      h('p', { class: 'sub' }, 'Seu progresso fica só neste navegador. Para continuar no celular (ou no Mac), exporte aqui e importe lá.'),
      h('div', { class: 'linha-botoes' },
        h('button', { class: 'btn primario', type: 'button', onclick: () => exp(exportarProgresso, 'Arquivo de progresso salvo') }, icone('baixar', 18), 'Exportar progresso'),
        h('button', { class: 'btn', type: 'button', onclick: () => escolher('juntar') }, icone('subir', 18), 'Importar e juntar'),
        h('button', { class: 'btn fantasma peq', type: 'button', onclick: () => escolher('substituir') }, 'Substituir tudo'),
        arquivo),
      h('hr', { class: 'sep' }),
      h('ol', { class: 'passo-a-passo' },
        h('li', {}, 'No aparelho de origem, toque em ', h('b', {}, 'Exportar progresso'), '. No iPhone, abre o menu de compartilhar: use AirDrop ou “Salvar em Arquivos”.'),
        h('li', {}, 'No outro aparelho, toque em ', h('b', {}, 'Importar e juntar'), ' e escolha o arquivo.'),
        h('li', {}, '“Juntar” soma os dois lados sem perder nada: dias, cards, textos e erros. Use “Substituir tudo” só se quiser apagar o que está aqui.'))),

    h('h2', { class: 'secao' }, 'Mandar seus dados para a rotina diária'),
    h('div', { class: 'painel' },
      h('p', { class: 'sub' }, 'A rotina diária do Claude lê estes arquivos no repositório para revisar seus textos, ver seus erros frequentes e criar cards e exercícios sob medida.'),
      h('div', { class: 'linha-botoes', style: 'margin-bottom:16px' },
        h('button', { class: 'btn', type: 'button', disabled: !P.E.textos.length, onclick: () => exp(exportarTextos, 'Arquivo de textos salvo') }, icone('baixar', 18), 'Exportar textos'),
        h('button', { class: 'btn', type: 'button', onclick: () => exp(exportarProgresso, 'Arquivo de progresso salvo') }, icone('baixar', 18), 'Exportar progresso')),
      h('ol', { class: 'passo-a-passo' },
        h('li', {}, 'Exporte os textos e/ou o progresso.'),
        h('li', {}, 'No site do GitHub, abra o repositório ', h('code', {}, 'alemao-diario'), ', entre na pasta ', h('code', {}, 'textos-enviados'), ' (textos) ou ', h('code', {}, 'progresso-enviado'), ' (progresso) e use ', h('b', {}, 'Add file → Upload files'), '.'),
        h('li', {}, 'Clique em ', h('b', {}, 'Commit changes'), '. Na próxima execução, a rotina diária lê os arquivos.')),
      h('p', { class: 'pequeno sub', style: 'margin:12px 0 0' }, '⚠ O repositório é público: qualquer pessoa pode ler esses arquivos. Não escreva dados pessoais (endereço, telefone, documentos) nos seus textos.')),
  );
}

iniciar();
