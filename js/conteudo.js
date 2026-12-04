// Carrega o conteúdo da pasta /content (atualizado pela rotina diária).
let cache = null;

async function json(caminho) {
  const r = await fetch(caminho, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`Não consegui abrir ${caminho} (${r.status})`);
  return r.json();
}
const talvez = (p, padrao) => json(p).catch(() => padrao);

export async function carregarConteudo() {
  if (cache) return cache;
  const curso = await json('content/curso.json');

  const unidades = await Promise.all(curso.unidades.map(async (u, i) => {
    const base = { ...u, numero: i + 1, cards: [], exercicios: [], gramatica: [] };
    if (!u.disponivel) return base;
    const [dados, cards] = await Promise.all([json(u.arquivo), json(u.cards)]);
    return {
      ...base, ...dados, id: u.id, titulo: u.titulo,
      cards: cards.cards.map(c => ({ ...c, unidade: u.id })),
      exercicios: (dados.exercicios || []).map(e => ({ ...e, unidade: u.id })),
    };
  }));

  const [extras, noticiasArq, licaoDia] = await Promise.all([
    talvez('content/cards/extras.json', { cards: [] }),
    talvez('content/noticias.json', { noticias: [] }),
    talvez('content/licao-do-dia.json', null),
  ]);
  const noticias = (noticiasArq.noticias || []).slice().sort((a, b) => b.data.localeCompare(a.data));

  const cardsExtras = (extras.cards || []).map(c => ({ ...c, unidade: c.unidade || 'extra', extra: true }));
  const cardsNoticias = noticias.flatMap(n => (n.cards || []).map(c => ({ ...c, unidade: 'noticias', noticia: n.id })));
  const todos = [...unidades.flatMap(u => u.cards), ...cardsExtras, ...cardsNoticias];

  cache = {
    curso, unidades, noticias, licaoDia, cardsExtras,
    temas: curso.temas || {},
    cards: todos,
    porId: new Map(todos.map(c => [c.id, c])),
    unidade: (id) => unidades.find(u => u.id === id),
  };
  return cache;
}
