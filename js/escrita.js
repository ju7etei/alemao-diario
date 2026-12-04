// Escrita com correção gratuita pelo LanguageTool (API pública, sem chave).
import { h, icone, campoTexto, toast, barra } from './ui.js';
import { botoesAudio, falar } from './audio.js';
import * as P from './progresso.js';
import { hoje, dataCurta } from './datas.js';
import { exportarTextos, resumoErrosEscrita } from './sincronizar.js';

const API = 'https://api.languagetool.org/v2/check';

export const CATEGORIAS = {
  ortografia: { nome: 'Ortografia', explic: 'Erro de ortografia. Confira as letras e os sinais ä, ö, ü e ß.' },
  maiusculas: { nome: 'Maiúsculas', explic: 'Em alemão, todo substantivo começa com maiúscula (der Tag, die Arbeit), assim como o início da frase e o Sie formal.' },
  concordancia: { nome: 'Concordância', explic: 'O artigo, o adjetivo e o substantivo precisam combinar em gênero, número e caso: der Tag, die Nacht, das Jahr. Depois de certas preposições o artigo muda (mit dem, für den).' },
  verbo: { nome: 'Verbo', explic: 'A terminação do verbo precisa combinar com o sujeito: ich wohne, du wohnst, er wohnt, wir wohnen.' },
  preposicao: { nome: 'Preposição e caso', explic: 'Cada preposição pede um caso: mit, bei, nach, aus + dativo; für, ohne, durch + acusativo.' },
  ordem: { nome: 'Ordem das palavras', explic: 'Lembre-se: o verbo conjugado fica na 2ª posição; em perguntas sim/não, na 1ª.' },
  idade: { nome: 'Idade com sein', explic: 'Idade usa sein, e não haben: Ich bin 35 Jahre alt.' },
  pontuacao: { nome: 'Pontuação', explic: 'Em alemão, a vírgula é obrigatória antes de aber, dass, weil e entre duas orações.' },
  confusao: { nome: 'Palavra trocada', explic: 'Existe uma palavra parecida que se encaixa melhor aqui.' },
  repeticao: { nome: 'Repetição', explic: 'Há uma palavra repetida.' },
  compostas: { nome: 'Palavras compostas', explic: 'Em alemão, as palavras compostas se escrevem juntas: Deutschkurs, Wochenende.' },
  estilo: { nome: 'Estilo', explic: 'A frase não está errada, mas há um jeito mais natural de dizer.' },
  tipografia: { nome: 'Digitação', explic: 'Detalhe de digitação: espaços, aspas ou traços.' },
  gramatica: { nome: 'Gramática', explic: 'Erro de gramática. Veja a sugestão.' },
  outros: { nome: 'Outros', explic: 'Veja a sugestão.' },
};

function categorizar(m) {
  const id = m.rule?.id || '';
  const cat = m.rule?.category?.id || '';
  if (/SPELLER|TYPO|SPELLING/.test(id) || cat === 'TYPOS') return 'ortografia';
  if (/AGREEMENT|KONGRUENZ|DE_CASE_AGREEMENT|ADJ/.test(id) && !/SUBJECT_VERB|VERB_AGREEMENT/.test(id)) return 'concordancia';
  if (/SUBJECT_VERB|VERBAGREEMENT|VERB_AGREEMENT|PRP_VER|VER_/.test(id)) return 'verbo';
  if (/PREP|PRAEP|PRÄP/.test(id)) return 'preposicao';
  if (/WORD_ORDER|VERB_POSITION|SATZSTELLUNG|POSITION/.test(id)) return 'ordem';
  if (/WORD_REPEAT|DOPPELUNG|REPEAT/.test(id)) return 'repeticao';
  if (cat === 'CASING' || /UPPERCASE|LOWERCASE|GROSS|KLEIN|_CASE$|^DE_CASE/.test(id)) return 'maiusculas';
  if (cat === 'PUNCTUATION' || /COMMA|KOMMA|PUNCT/.test(id)) return 'pontuacao';
  if (cat === 'CONFUSED_WORDS') return 'confusao';
  if (cat === 'COMPOUNDING') return 'compostas';
  if (cat === 'STYLE' || cat === 'REDUNDANCY' || cat === 'COLLOQUIALISMS') return 'estilo';
  if (cat === 'TYPOGRAPHY') return 'tipografia';
  if (cat === 'GRAMMAR') return 'gramatica';
  return 'outros';
}

export async function corrigir(texto) {
  const corpo = new URLSearchParams({ text: texto, language: 'de-DE', motherTongue: 'pt-BR', level: 'default' });
  const r = await fetch(API, { method: 'POST', body: corpo, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  if (r.status === 429) throw new Error('Muitas correções seguidas. Espere um minuto e tente de novo.');
  if (!r.ok) throw new Error(`O LanguageTool não respondeu (${r.status}). Tente de novo em instantes.`);
  const dados = await r.json();
  const doLT = (dados.matches || []).map(m => {
    const trecho = texto.substr(m.offset, m.length);
    const sugestoes = (m.replacements || []).slice(0, 2).map(x => x.value);
    let categoria = categorizar(m);
    if (sugestoes[0] && sugestoes[0] !== trecho && sugestoes[0].toLowerCase() === trecho.toLowerCase()) categoria = 'maiusculas';
    return { inicio: m.offset, tamanho: m.length, trecho, sugestoes, categoria, regra: m.rule?.id || '', mensagem: m.message || '' };
  });
  // Junta com as verificações próprias, sem sobrepor o que o LanguageTool já marcou.
  const locais = verificacoesLocais(texto).filter(l => !doLT.some(m => l.inicio < m.inicio + m.tamanho && m.inicio < l.inicio + l.tamanho));
  return [...doLT, ...locais].sort((a, b) => a.inicio - b.inicio);
}

// Erros típicos de iniciante que o LanguageTool costuma deixar passar.
const PRONOMES = 'ich|du|er|sie|es|wir|ihr|Sie|man';
const INICIOS = 'Heute|Morgen|Morgens|Abends|Mittags|Jetzt|Dann|Deshalb|Leider|Hier|Dort|Oft|Manchmal|Vielleicht|Natürlich|Danach|Später|Gestern|Am \\p{L}+|Im \\p{L}+|Um \\d+(?: Uhr)?|Nach der \\p{L}+|In \\p{Lu}\\p{L}+';
export function verificacoesLocais(texto) {
  const erros = [];
  const add = (m, sugestao, categoria, mensagem) => erros.push({ inicio: m.index, tamanho: m[0].length, trecho: m[0], sugestoes: [sugestao], categoria, regra: 'LOCAL_' + categoria.toUpperCase(), mensagem });
  // "Heute ich lerne" → "Heute lerne ich"
  const reInv = new RegExp(`(?<=^|[.!?]\\s+)(${INICIOS}) (${PRONOMES}) (\\p{Ll}[\\p{L}]*)`, 'gu');
  for (const m of texto.matchAll(reInv)) add(m, `${m[1]} ${m[3]} ${m[2]}`, 'ordem', 'Depois de uma expressão de tempo ou lugar no início da frase, o verbo vem logo em seguida e o sujeito vai para depois dele (inversão).');
  // "Ich habe 35 Jahre" → "Ich bin 35 Jahre alt"
  for (const m of texto.matchAll(/\b(ich|Ich) habe (\d+) Jahre( alt)?/g)) add(m, `${m[1]} bin ${m[2]} Jahre alt`, 'idade', 'Idade usa sein: Ich bin … Jahre alt.');
  return erros;
}

// Sugestões de tema, de acordo com a unidade em que você está.
const TEMAS = [
  { de: 'Stell dich vor.', pt: 'Apresente-se: nome, de onde você é, onde mora, que línguas fala.', dica: 'Ich heiße… Ich komme aus… Ich wohne in… Ich spreche…' },
  { de: 'Mein Tag', pt: 'Descreva o seu dia. Comece frases com Morgens, Um … Uhr, Mittags, Abends.', dica: 'Lembre-se da inversão: Morgens trinke ich Kaffee.' },
  { de: 'Mein Wochenende', pt: 'O que você faz no fim de semana?', dica: 'Am Samstag… Am Sonntag… Dann… Abends…' },
  { de: 'Meine Familie', pt: 'Fale da sua família: quem são, onde moram, o que fazem.', dica: 'Mein Bruder wohnt in… Meine Mutter ist… von Beruf.' },
  { de: 'Warum lerne ich Deutsch?', pt: 'Por que você aprende alemão? Use deshalb.', dica: 'Ich lerne Deutsch, denn… Deshalb lerne ich jeden Tag.' },
  { de: 'Eine Nachricht an einen Freund', pt: 'Escreva uma mensagem curta para um amigo, cumprimentando e perguntando como ele está.', dica: 'Hallo …! Wie geht es dir? Mir geht es gut… Bis bald!' },
  { de: 'Meine Stadt', pt: 'Descreva a sua cidade: o que há nela, como é o tempo.', dica: 'In São Paulo gibt es… Im Sommer ist es…' },
];

function temaDoDia(C) {
  const ld = C.licaoDia && C.licaoDia.data === hoje() ? C.licaoDia : null;
  if (ld?.escrita) return ld.escrita;
  const n = Math.floor(Date.now() / 86400000);
  return TEMAS[n % TEMAS.length];
}

export function telaEscrever(view, params, C) {
  const tema = temaDoDia(C);
  let atual = null; // texto salvo desta sessão
  const inicio = Date.now();

  const campo = campoTexto({ multilinha: true, placeholder: 'Schreib hier… (escreva aqui em alemão)' });
  campo.input.style.minHeight = '180px';
  campo.input.value = sessionStorage.getItem('rascunho-escrita') || '';
  const contador = h('span', { class: 'pequeno sub' });
  const atualizarContador = () => {
    const n = campo.input.value.trim().split(/\s+/).filter(Boolean).length;
    contador.textContent = n === 1 ? '1 palavra' : `${n} palavras`;
    sessionStorage.setItem('rascunho-escrita', campo.input.value);
  };
  campo.input.addEventListener('input', () => { atualizarContador(); resultado.classList.add('desatualizado'); });
  atualizarContador();

  const resultado = h('div', { class: 'resultado-escrita' });
  const btCorrigir = h('button', { class: 'btn primario', type: 'button' }, icone('check', 18), 'Corrigir');
  const btOuvir = h('button', { class: 'btn', type: 'button' }, icone('som', 18), 'Ouvir');
  btOuvir.onclick = () => campo.input.value.trim() && falar(campo.input.value, { botao: btOuvir });
  const btNovo = h('button', { class: 'btn fantasma', type: 'button' }, icone('mais', 18), 'Novo texto');
  btNovo.onclick = () => { campo.input.value = ''; atual = null; resultado.replaceChildren(); atualizarContador(); campo.input.focus(); };

  btCorrigir.onclick = async () => {
    const texto = campo.input.value.trim();
    if (texto.length < 3) { toast('Escreva pelo menos uma frase.'); return; }
    btCorrigir.disabled = true; btCorrigir.lastChild.textContent = 'Corrigindo…';
    try {
      const erros = await corrigir(texto);
      // Salva (ou atualiza) o texto para a rotina diária revisar.
      if (!atual) {
        atual = { id: `${hoje()}-${Date.now().toString(36)}`, data: hoje(), tema: tema.de, texto, erros, versoes: 1, textoInicial: texto, errosIniciais: erros };
        P.E.textos.push(atual);
        for (const e of erros) P.E.escrita[e.categoria] = (P.E.escrita[e.categoria] || 0) + 1;
      } else {
        Object.assign(atual, { texto, erros, versoes: (atual.versoes || 1) + 1 });
      }
      P.marcarEstudo(Math.max(1, Math.round((Date.now() - inicio) / 60000)));
      mostrarResultado(texto, erros);
      desenharHistorico();
    } catch (e) {
      resultado.replaceChildren(h('div', { class: 'feedback errado' }, h('div', { class: 'cabeca' }, icone('x', 18), 'Não consegui corrigir'),
        h('div', { class: 'explic' }, e.message === 'Failed to fetch' ? 'Sem conexão com o LanguageTool. Verifique a internet e tente de novo.' : e.message)));
    }
    btCorrigir.disabled = false; btCorrigir.lastChild.textContent = 'Corrigir';
  };

  function aplicar(e, sugestao) {
    const t = campo.input.value;
    // Procura o trecho perto da posição original (o texto pode ter mudado um pouco).
    let pos = t.indexOf(e.trecho, Math.max(0, e.inicio - 20));
    if (pos < 0) pos = t.indexOf(e.trecho);
    if (pos < 0) { toast('Não encontrei mais esse trecho.'); return; }
    campo.input.value = t.slice(0, pos) + sugestao + t.slice(pos + e.trecho.length);
    atualizarContador();
    toast('Correção aplicada. Clique em Corrigir de novo para conferir.');
  }

  function mostrarResultado(texto, erros) {
    resultado.classList.remove('desatualizado');
    if (!erros.length) {
      resultado.replaceChildren(h('div', { class: 'feedback' },
        h('div', { class: 'cabeca' }, h('span', { class: 'selo ok' }, icone('check', 16)), 'Nenhum erro encontrado. Sehr gut!'),
        h('div', { class: 'explic' }, 'O corretor não pega tudo (principalmente a ordem das palavras). Confira se o verbo está na 2ª posição.')));
      return;
    }
    // Texto com os erros destacados
    const marcado = h('div', { class: 'texto-marcado de' });
    let pos = 0;
    erros.slice().sort((a, b) => a.inicio - b.inicio).forEach((e, i) => {
      if (e.inicio < pos) return;
      marcado.append(texto.slice(pos, e.inicio));
      const marca = h('mark', { class: 'erro-marca', title: CATEGORIAS[e.categoria]?.nome, onclick: () => document.getElementById('erro-' + i)?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, texto.substr(e.inicio, e.tamanho) || '␣', h('sup', {}, i + 1));
      marcado.append(marca);
      pos = e.inicio + e.tamanho;
      e._i = i;
    });
    marcado.append(texto.slice(pos));

    const lista = h('div', { class: 'lista-erros' }, erros.map((e, i) => {
      const cat = CATEGORIAS[e.categoria] || CATEGORIAS.outros;
      return h('div', { class: 'erro-item', id: 'erro-' + i },
        h('div', { class: 'erro-topo' }, h('span', { class: 'num-erro' }, i + 1), h('span', { class: 'tag' }, cat.nome)),
        h('div', { class: 'de erro-troca' },
          h('s', {}, e.trecho || '(espaço)'),
          e.sugestoes.length ? [' → ', ...e.sugestoes.map((s, k) => h('button', { class: 'sugestao', type: 'button', title: 'Aplicar', onclick: () => aplicar(e, s) }, s || '(apagar)'))] : null),
        h('div', { class: 'explic' }, e.regra.startsWith('LOCAL_') ? e.mensagem : cat.explic),
        e.mensagem && !e.regra.startsWith('LOCAL_') ? h('details', { class: 'original' }, h('summary', {}, 'Explicação original (em alemão)'), h('div', {}, e.mensagem)) : null);
    }));

    resultado.replaceChildren(
      h('div', { class: 'feedback' },
        h('div', { class: 'cabeca' }, h('span', { class: 'selo nao' }, String(erros.length)), erros.length === 1 ? '1 ponto para revisar' : `${erros.length} pontos para revisar`),
        h('div', { class: 'explic' }, 'Toque numa sugestão para aplicá-la no seu texto.')),
      marcado, lista);
  }

  // Histórico de textos
  const historico = h('div');
  function desenharHistorico() {
    const textos = P.E.textos.slice().reverse();
    if (!textos.length) { historico.replaceChildren(h('p', { class: 'sub' }, 'Seus textos corrigidos aparecem aqui.')); return; }
    historico.replaceChildren(...textos.slice(0, 30).map(t => {
      const det = h('div', { style: 'display:none;margin-top:10px' },
        h('div', { class: 'de', style: 'font-size:17px;white-space:pre-wrap' }, t.texto),
        t.erros?.length ? h('ul', { class: 'pequeno sub' }, t.erros.map(e => h('li', {}, `${e.trecho} → ${e.sugestoes[0] ?? '?'} (${CATEGORIAS[e.categoria]?.nome || e.categoria})`))) : null,
        h('div', { class: 'linha-botoes', style: 'margin-top:8px' },
          botoesAudio(t.texto, { comLento: true }),
          h('button', { class: 'btn peq', type: 'button', onclick: () => { campo.input.value = t.texto; atual = t; atualizarContador(); window.scrollTo({ top: 0, behavior: 'smooth' }); } }, 'Editar'),
          h('button', { class: 'btn peq fantasma', type: 'button', onclick: () => { if (confirm('Apagar este texto do navegador?')) { P.E.textos = P.E.textos.filter(x => x !== t); P.salvar(); desenharHistorico(); } } }, 'Apagar')));
      return h('div', { class: 'item-card', style: 'display:block' },
        h('div', { style: 'cursor:pointer;display:flex;justify-content:space-between;gap:12px', onclick: () => { det.style.display = det.style.display === 'none' ? 'block' : 'none'; } },
          h('div', {}, h('div', { class: 'de', style: 'font-size:17px' }, t.texto.slice(0, 70) + (t.texto.length > 70 ? '…' : '')), h('div', { class: 'pequeno sub' }, `${dataCurta(t.data)} · ${t.erros?.length || 0} ${t.erros?.length === 1 ? 'erro' : 'erros'}`)),
          icone('olho', 18)),
        det);
    }));
  }
  desenharHistorico();

  const resumo = resumoErrosEscrita();
  const maisComuns = Object.entries(resumo).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const maxC = maisComuns[0]?.[1] || 1;

  view.append(
    h('div', { class: 'eyebrow' }, 'Escrita com correção'),
    h('h1', {}, 'Escrever'),
    painelRevisoes(C),
    h('div', { class: 'painel suave', style: 'margin:20px 0' },
      h('div', { class: 'eyebrow' }, 'Tema de hoje'),
      h('div', { class: 'de-medio' }, tema.de),
      h('div', { class: 'sub', style: 'margin-top:4px' }, tema.pt),
      tema.dica ? h('div', { class: 'pequeno sub', style: 'margin-top:8px' }, icone('dica', 14), ' ', h('span', { class: 'de' }, tema.dica)) : null),
    campo.el,
    h('div', { class: 'linha-botoes' }, btCorrigir, btOuvir, btNovo, h('span', { style: 'margin-left:auto' }, contador)),
    h('p', { class: 'pequeno sub', style: 'margin-top:10px' }, 'A correção é feita pelo LanguageTool, um serviço gratuito: seu texto é enviado para lá só quando você clica em Corrigir.'),
    resultado,
    maisComuns.length ? h('div', { class: 'secao' }, h('h2', {}, 'Seus erros mais comuns na escrita'),
      h('div', { class: 'painel', style: 'padding:6px 22px' }, maisComuns.map(([c, n]) =>
        h('div', { class: 'erro-linha' }, h('span', {}, CATEGORIAS[c]?.nome || c), barra(100 * n / maxC), h('span', {}, n))))) : null,
    h('div', { class: 'secao' },
      h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px' },
        h('h2', { style: 'margin:0' }, 'Meus textos'),
        h('button', { class: 'btn peq', type: 'button', disabled: !P.E.textos.length, onclick: async () => { const r = await exportarTextos(); if (r !== 'cancelado') { P.E.textosExportadosEm = hoje(); P.salvar(); toast('Arquivo de textos salvo'); } } }, icone('baixar', 16), 'Exportar textos')),
      h('p', { class: 'pequeno sub' }, 'Para a rotina diária revisar seus textos e criar cards com seus erros: exporte, coloque o arquivo na pasta textos-enviados do projeto e envie ao GitHub (passo a passo na página Progresso). Lembre-se: essa pasta é pública.'),
      h('div', { class: 'lista-cards' }, historico)),
  );
}

// Revisão detalhada dos seus textos, preparada pela rotina diária (content/licao-do-dia.json → revisoes).
function painelRevisoes(C) {
  const revs = C.licaoDia?.revisoes || [];
  if (!revs.length) return null;
  return h('div', { class: 'secao', style: 'margin-top:20px' },
    h('div', { class: 'eyebrow' }, `Revisão da rotina diária · ${dataCurta(C.licaoDia.data || hoje())}`),
    revs.map(r => h('div', { class: 'painel' },
      r.original ? h('div', { class: 'de', style: 'font-size:17px;color:var(--muted);text-decoration:line-through;text-decoration-thickness:1px' }, r.original) : null,
      h('div', { class: 'linha-botoes', style: 'margin:8px 0;align-items:flex-start;flex-wrap:nowrap' },
        h('div', { class: 'de-medio', style: 'flex:1' }, r.corrigido), botoesAudio(r.corrigido)),
      (r.comentarios || []).length ? h('ul', { class: 'pequeno', style: 'margin:8px 0 0;padding-left:18px' }, r.comentarios.map(c => h('li', { style: 'margin-bottom:4px' }, c))) : null)));
}
