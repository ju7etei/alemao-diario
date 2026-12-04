// Exportar e importar: levar o progresso entre aparelhos e mandar seus textos para a rotina diária.
import * as P from './progresso.js';
import { hoje } from './datas.js';

// Salva um arquivo JSON. No celular, abre o menu de compartilhar (AirDrop, Arquivos, e-mail…).
export async function salvarArquivo(nome, obj) {
  const texto = JSON.stringify(obj, null, 2);
  const blob = new Blob([texto], { type: 'application/json' });
  const celular = matchMedia('(pointer: coarse)').matches;
  try {
    const arquivo = new File([blob], nome, { type: 'application/json' });
    if (celular && navigator.canShare?.({ files: [arquivo] })) {
      await navigator.share({ files: [arquivo], title: nome });
      return 'compartilhado';
    }
  } catch (e) {
    if (e.name === 'AbortError') return 'cancelado';
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'baixado';
}

export function exportarProgresso() {
  return salvarArquivo(`progresso-alemao-${hoje()}.json`, {
    tipo: 'progresso-alemao-diario', versao: 1, exportadoEm: new Date().toISOString(), estado: P.E,
  });
}

export function exportarTextos() {
  const textos = P.E.textos.map(t => ({ id: t.id, data: t.data, textoInicial: t.textoInicial || t.texto, textoFinal: t.texto, tema: t.tema, errosIniciais: t.errosIniciais || t.erros, errosRestantes: t.erros }));
  return salvarArquivo(`textos-${hoje()}.json`, {
    tipo: 'textos-alemao-diario', versao: 1, exportadoEm: new Date().toISOString(),
    resumo: resumoErrosEscrita(), textos,
  });
}

export function resumoErrosEscrita() {
  const cont = {};
  for (const t of P.E.textos) for (const e of t.errosIniciais || t.erros || []) cont[e.categoria] = (cont[e.categoria] || 0) + 1;
  return cont;
}

export function lerArquivo(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => { try { resolve(JSON.parse(r.result)); } catch { reject(new Error('O arquivo não é um JSON válido.')); } };
    r.onerror = () => reject(new Error('Não consegui ler o arquivo.'));
    r.readAsText(file);
  });
}

// Junta dois progressos (por exemplo, Mac + celular) sem perder nada.
export function juntar(a, b) {
  const maiorT = (x, y) => (!x ? y : !y ? x : (y.t || 0) > (x.t || 0) ? y : x);
  const porChave = (x = {}, y = {}, escolher) => {
    const r = { ...x };
    for (const [k, v] of Object.entries(y)) r[k] = escolher(r[k], v);
    return r;
  };
  const maisRecente = (x, y) => {
    if (!x) return y; if (!y) return x;
    const dx = x.ultimo || x.visto || '', dy = y.ultimo || y.visto || '';
    if (dy !== dx) return dy > dx ? y : x;
    return (y.reps || 0) + (y.acertos || 0) > (x.reps || 0) + (x.acertos || 0) ? y : x;
  };
  const unico = (lista, chave) => { const m = new Map(); for (const i of lista) m.set(chave(i), i); return [...m.values()]; };
  const ultimaLicao = (s) => (s.licoes || []).map(l => l.data).sort().at(-1) || '';
  const maisNovo = ultimaLicao(b) >= ultimaLicao(a) ? b : a;

  return {
    ...a,
    versao: 1,
    criadoEm: [a.criadoEm, b.criadoEm].filter(Boolean).sort()[0],
    dias: [...new Set([...(a.dias || []), ...(b.dias || [])])].sort(),
    minutos: porChave(a.minutos, b.minutos, (x, y) => Math.max(x || 0, y || 0)),
    cards: porChave(a.cards, b.cards, maisRecente),
    exercicios: porChave(a.exercicios, b.exercicios, maiorT),
    temas: porChave(a.temas, b.temas, maiorT),
    historico: porChave(a.historico, b.historico, maiorT),
    erros: unico([...(a.erros || []), ...(b.erros || [])], e => [e.data, e.id, e.pedido, e.resposta].join('|')).slice(-300),
    licoes: unico([...(a.licoes || []), ...(b.licoes || [])], l => [l.data, l.unidade, l.minutos, l.acerto, l.cards].join('|')).sort((x, y) => x.data.localeCompare(y.data)),
    nivel: maisNovo.nivel || a.nivel,
    unidadeAtual: [a.unidadeAtual, b.unidadeAtual].filter(Boolean).sort().at(-1),
    gramatica: porChave(a.gramatica, b.gramatica, (x, y) => Math.max(x || 0, y || 0)),
    textos: unico([...(a.textos || []), ...(b.textos || [])], t => t.id).sort((x, y) => x.data.localeCompare(y.data)),
    escrita: porChave(a.escrita, b.escrita, (x, y) => Math.max(x || 0, y || 0)),
    noticiasLidas: [...new Set([...(a.noticiasLidas || []), ...(b.noticiasLidas || [])])],
  };
}

export async function importarProgresso(file, modo = 'juntar') {
  const dados = await lerArquivo(file);
  const estado = dados?.tipo === 'progresso-alemao-diario' ? dados.estado : dados?.versao && dados?.cards ? dados : null;
  if (!estado) throw new Error('Este arquivo não é um progresso do Alemão Diário.');
  const novo = modo === 'substituir' ? estado : juntar(JSON.parse(JSON.stringify(P.E)), estado);
  P.substituirTudo(novo);
  return novo;
}
