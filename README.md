# Alemão Diário

Site pessoal e gratuito para estudar alemão todos os dias (A1 → A2: formar frases e conversar).

- Site estático: HTML, CSS e JavaScript. Sem servidor, sem API paga, sem chave.
- Conteúdo em `content/` (JSON), atualizado uma vez por dia por uma tarefa agendada do Claude (veja `ROTINA_DIARIA.md`).
- Progresso salvo só no seu navegador (localStorage).

## Abrir no Mac
Dê dois cliques em `abrir-site.command`. Ele abre http://localhost:8000. Para fechar, feche a janela do Terminal.

## Estrutura
```
index.html, css/, js/        o site
content/curso.json           disciplina e lista de unidades
content/unidades/*.json      gramática, texto e exercícios de cada unidade
content/cards/*.json         cards de frases (u01, u02, u03, extras)
content/noticias.json        notícias adaptadas para A1/A2
content/licao-do-dia.json    foco extra do dia (opcional, preenchido pela rotina)
meus-documentos/             seu material de estudo (PÚBLICO!)
```

## Rotina diária
Veja `ROTINA_DIARIA.md`. Antes de cada commit de conteúdo: `python3 ferramentas/validar.py`.
