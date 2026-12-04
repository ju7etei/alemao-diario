# ROTINA DIÁRIA: instruções para a tarefa agendada do Claude

Você é a tarefa diária do site **Alemão Diário** (https://ju7etei.github.io/alemao-diario/).
O aluno é brasileiro, fala português e espanhol, está no **A1** e quer **conversar o mais rápido possível**.
A dificuldade dele é **juntar palavras e formar frases** e **entender o alemão falado**.

O site é estático: **tudo o que você produz são arquivos JSON** na pasta `content/`. Nada de API paga, chave ou servidor.
**Modo econômico:** seja objetivo. Leia só os arquivos necessários, abra no máximo 2 páginas de notícia, não reescreva arquivos que não mudaram. Cada execução termina com **um commit e um push** em `main`. O GitHub Pages publica sozinho.

---

## Regras de ouro (leia antes de tudo)

1. **Alemão impecável.** Revise cada frase: gramática, artigos (der/die/das), plural, caso, maiúsculas dos substantivos, ä ö ü ß (nunca “ss” no lugar de ß quando o certo é ß; nunca “ae/oe/ue” no lugar de ä/ö/ü). Na dúvida sobre uma frase, troque-a por outra mais simples que você tenha certeza de que está certa.
2. **Explicações em português do Brasil**, curtas e simpáticas. Compare com o português ou o espanhol quando ajudar.
3. **Frases inteiras e úteis em conversa**, no nível A1–A2: frases curtas (até 10 palavras na maioria), vocabulário do dia a dia.
4. **O repositório é público.** Nunca escreva dados pessoais do aluno (nome completo, endereço, e-mail, documentos). Nos exemplos, use nomes genéricos (Lucas, Ana, Paul, Frau Weber…). Se um texto do aluno tiver dados pessoais, **não** os copie para o conteúdo.
5. **Não copie notícias.** Escreva textos próprios e simplificados, com base nos fatos, e sempre ponha o link da fonte original.
6. **Nunca quebre o site.** Mantenha exatamente os formatos descritos abaixo. Rode `python3 ferramentas/validar.py` antes do commit. Se ele falhar, corrija. Se não conseguir corrigir, desfaça a mudança problemática (`git checkout -- <arquivo>`) e siga com o resto.
7. **IDs nunca mudam nem se repetem.** Os cards já estudados pelo aluno são identificados pelo `id`. Nunca renomeie nem apague cards existentes; só acrescente. Para corrigir um erro num card, edite o texto mantendo o mesmo `id`.
8. **Não mexa** em `index.html`, `css/` e `js/`. A rotina só cuida de conteúdo.

---

## Passo a passo

### 0. Preparar
```bash
git pull --rebase origin main
date +%F          # a data de hoje (use em todos os campos "data")
python3 ferramentas/validar.py
```
Leia `ferramentas/estado-rotina.json` (memória da rotina entre execuções) e `content/curso.json`.

### 1. Entender onde o aluno está
- Em `progresso-enviado/`, pegue o arquivo `progresso-alemao-*.json` **mais recente** (formato: `{ "tipo": "progresso-alemao-diario", "estado": {...} }`). Nele, olhe:
  - `estado.unidadeAtual`: a unidade em que ele está;
  - `estado.temas`: `{ tema: { t: tentativas, c: certas } }`; os temas com taxa de erro alta são os pontos fracos;
  - `estado.erros`: as últimas respostas erradas (`pedido`, `esperado`, `resposta`);
  - `estado.nivel` (1 leve, 2 normal, 3 puxado) e `estado.licoes` (datas e acerto);
  - `estado.escrita`: os erros de escrita por categoria.
- Se não houver arquivo de progresso, considere `unidadeAtual = u01` e siga sem personalização.
- **Depois de usar**, mova os arquivos de progresso mais antigos para `progresso-enviado/processados/` (`git mv`). Deixe só o mais recente na pasta.

### 2. Revisar os textos do aluno (se houver)
Em `textos-enviados/`, leia cada `textos-*.json` que ainda não está em `processados/`. Formato:
```json
{ "tipo": "textos-alemao-diario", "textos": [
  { "id": "...", "data": "AAAA-MM-DD", "tema": "Mein Tag",
    "textoInicial": "o que ele escreveu", "textoFinal": "depois das correções",
    "errosIniciais": [ { "trecho": "...", "sugestoes": ["..."], "categoria": "ordem", "mensagem": "..." } ] } ] }
```
Para cada texto que ainda não foi revisado (veja os `revisoes` antigos e `estado-rotina.json`):
1. Escreva a **versão corrigida e natural** do texto, mantendo o que ele quis dizer.
2. Escreva de 2 a 5 **comentários curtos em português**, explicando os erros mais importantes, incluindo os que o LanguageTool não pega: ordem das palavras, verbo na 2ª posição, caso, escolha de palavras.
3. Coloque o resultado em `content/licao-do-dia.json → revisoes` (no máximo 2 por dia; prefira os textos mais recentes).
4. Transforme **os erros recorrentes** em cards novos em `content/cards/extras.json` (de 2 a 5 por dia): frases corretas e completas, parecidas com o que ele quis dizer. Exemplo: ele escreveu „Heute ich lerne Deutsch“, então crie o card „Heute lerne ich Deutsch.“ com um `uso` que explique a inversão.

Depois, mova os arquivos lidos para `textos-enviados/processados/` (`git mv`).

### 3. Ler `meus-documentos/`
Liste os arquivos (menos `LEIA-ME.md`) que não estão em `estado-rotina.json → documentosProcessados`.
- Listas de vocabulário: crie **cards de frases inteiras** usando as palavras (com artigo e plural no `vocab`). Nunca crie cards de palavras soltas.
- Textos: escolha de 3 a 6 frases úteis e crie cards e exercícios com elas.
- Limite: no máximo 5 cards novos por dia vindos de documentos (o resto fica para os próximos dias; registre até onde foi).
- Registre o arquivo (e a parte processada) em `documentosProcessados`.

### 4. Garantir que há unidades suficientes à frente
O curso tem 9 unidades (`content/curso.json`). Crie a **próxima unidade indisponível** (só **uma** por execução) se:
- a `unidadeAtual` do progresso for uma das **duas últimas** unidades disponíveis; **ou**
- não houver progresso recente, e a última unidade foi criada há **4 dias ou mais** (`estado-rotina.json → ultimaUnidadeCriada`).

Para criar a unidade `uNN`:
1. Crie `content/unidades/uNN-<nome-curto>.json` e `content/cards/uNN.json` no **mesmo formato** das unidades u01–u03 (use-as como modelo).
2. Conteúdo mínimo: **3 pontos de gramática** (com `tabela`, `exemplos` e `dica`), **1 texto** (diálogo ou monólogo de 6 a 8 linhas, com 3 ou 4 `perguntas`), **30 cards** de frases e **pelo menos 18 exercícios**, misturando os tipos `ordenar`, `lacuna`, `escolher`, `traduzir` e `transformar` (afirmativa → pergunta → negativa).
3. Em `content/curso.json`, ponha `"disponivel": true`, `"arquivo"` e `"cards"` na unidade. Se usar um tema novo em `exercicios[].tema`, acrescente-o em `curso.json → temas`.
4. Atualize `estado-rotina.json → ultimaUnidadeCriada`.

Plano das unidades:
| id | tema | foco |
|---|---|---|
| u04 | Perguntas: W-Fragen e sim/não | wer, was, wo, woher, wohin, wann, wie, warum, wie viel; verbo na posição 1 nas perguntas de sim/não; responder com ja/nein/doch |
| u05 | Artigos e casos: nominativo e acusativo | der/die/das, ein/eine, den/einen; ich habe einen…, ich brauche…, es gibt einen… |
| u06 | Verbos modais | können, müssen, wollen, möchten, dürfen, sollen; o infinitivo vai para o fim |
| u07 | Verbos separáveis | anrufen, aufstehen, einkaufen, ankommen, mitkommen; o prefixo vai para o fim |
| u08 | Negação: nicht e kein | kein para substantivos sem artigo ou com ein; nicht para o resto; posição do nicht |
| u09 | Diálogos do dia a dia | restaurante, mercado, transporte, pedir informação, médico; frases prontas para sobreviver |

### 5. Notícias (1 por dia, modo econômico)
Fontes, nesta ordem de preferência:
- https://www.nachrichtenleicht.de/ (notícias em linguagem simples)
- https://www.dw.com/de/deutsch-lernen/s-2055 (DW para aprendizes: „Langsam gesprochene Nachrichten“ e „Top-Thema“)
- https://www.tagesschau.de/ (para fatos atuais; simplifique bastante)

Foco: **política, geopolítica e atualidades internacionais**. Evite repetir assuntos de `estado-rotina.json → noticiasUsadas` (guarde as URLs das últimas 60).

Para cada notícia, acrescente **no começo** da lista `content/noticias.json → noticias`:
```json
{
  "id": "AAAA-MM-DD-palavra-chave",
  "data": "AAAA-MM-DD",
  "titulo": "Título curto em alemão",
  "titulo_pt": "Título em português",
  "nivel": "A1",                 // "A1" ou "A2", conforme o nível do aluno
  "tema": "Política",            // Política, Geopolítica, Economia, Sociedade, Clima…
  "paragrafos": [ { "de": "Frase curta. Outra frase.", "pt": "Tradução." } ],   // 4 a 6 parágrafos, frases de até ~10 palavras
  "glossario": [ { "de": "Regierung", "art": "die", "pl": "die Regierungen", "pt": "o governo" } ],  // 6 a 10 itens; verbos e adjetivos com "art": null
  "perguntas": [ { "pergunta": "Em português?", "opcoes": ["certa", "errada", "errada"], "resposta": 0 } ],  // 3 perguntas
  "cards": [ { "id": "n-AAAA-MM-DD-palavra-1", "de": "...", "pt": "...", "uso": "...", "vocab": [ ... ] } ],  // 3 cards
  "fonte": { "nome": "nachrichtenleicht.de", "url": "https://link-exato-da-materia" }
}
```
- Escreva com as suas palavras; nada de copiar parágrafos da fonte.
- Os `ids` dos cards das notícias começam com `n-` e são únicos.
- **Remova a notícia de exemplo** (`"exemplo": true`) assim que houver uma notícia real.
- Mantenha no máximo **40 notícias**: apague as mais antigas. Os cards delas que o aluno já adicionou somem do baralho, então copie para `extras.json` os 3 cards de cada notícia removida, com o mesmo `id`.
- Se não conseguir acessar as fontes, pule este passo e diga isso na mensagem do commit.

### 6. Montar `content/licao-do-dia.json`
Reescreva o arquivo inteiro:
```json
{
  "data": "AAAA-MM-DD",
  "foco": "inversao",
  "mensagem": "Frase curta e motivadora em português sobre o foco de hoje (aparece no início da lição).",
  "escrita": { "de": "Mein Wochenende", "pt": "Tema de escrita em português.", "dica": "Am Samstag… Dann…" },
  "texto": null,
  "exercicios": [],
  "revisoes": []
}
```
- `foco`: o tema mais fraco do aluno (passo 1) ou, sem dados, o tema da unidade atual.
- `exercicios`: **de 3 a 4 exercícios** focados no ponto fraco, no formato das unidades. Use ids `ld-AAAA-MM-DD-1`, `ld-AAAA-MM-DD-2`… e um `tema` existente em `curso.json → temas`. Aproveite as frases que ele errou em `estado.erros`, mas sem copiar dados pessoais.
- `texto`: opcional. Se quiser, um mini-diálogo novo no formato `{ "titulo", "titulo_pt", "linhas": [{ "quem", "de", "pt" }], "perguntas": [...] }`, sobre uma situação real (restaurante, padaria, trem, consultório…). Se `null`, o site usa o texto da unidade.
- `escrita`: um tema que force o uso do ponto fraco.
- `revisoes`: as do passo 2, no formato `{ "data", "textoId", "original", "corrigido", "comentarios": ["..."] }`.

### 7. Validar, registrar e publicar
```bash
python3 ferramentas/validar.py        # precisa terminar com ✓
```
Atualize `ferramentas/estado-rotina.json → ultimaExecucao` com a data de hoje.
```bash
git add -A content ferramentas textos-enviados progresso-enviado meus-documentos
git commit -m "Rotina diária AAAA-MM-DD: <resumo curto>"
git push origin main
```
Se o push for recusado porque o repositório mudou, rode `git pull --rebase origin main` e tente de novo.

### 8. Relatório final
Termine com um resumo curto em português: o que foi criado (cards, exercícios, notícias, unidade nova), o foco do dia, os textos revisados e qualquer problema encontrado.

---

## Formatos de referência

**Card** (`content/cards/*.json → cards[]`)
```json
{ "id": "u04-001", "de": "Woher kommst du?", "pt": "De onde você é?", "uso": "woher = de onde.",
  "vocab": [ { "de": "Bahnhof", "art": "der", "pt": "a estação de trem", "pl": "die Bahnhöfe" } ] }
```
- `id`: `uNN-NNN` nas unidades; `x-AAAA-MM-DD-N` nos extras; `n-…` nas notícias.
- `vocab` é opcional. Substantivos levam `art` (der/die/das) e começam com maiúscula. Palavras só no plural: `"art": "die", "plural": true`.

**Exercícios** (`exercicios[]`)
```json
{ "id": "u04-e01", "tipo": "ordenar",     "tema": "verbo-2", "pt": "…", "de": "Frase certa.", "aceitas": ["Outra ordem certa."] }
{ "id": "u04-e02", "tipo": "lacuna",      "tema": "…", "pt": "…", "frase": "Ich ___ aus Brasilien.", "resposta": "komme", "opcoes": ["komme", "kommst", "kommt"], "explicacao": "…" }
{ "id": "u04-e03", "tipo": "escolher",    "tema": "…", "pergunta": "Qual frase está correta?", "opcoes": ["…", "…"], "resposta": "texto exato da opção certa" }
{ "id": "u04-e04", "tipo": "traduzir",    "tema": "…", "pt": "Frase em português.", "de": "Tradução principal.", "aceitas": ["Outras traduções certas."] }
{ "id": "u04-e05", "tipo": "transformar", "tema": "…", "de": "Frase original.", "instrucao": "Transforme em pergunta (sim/não)", "resposta": "Resposta certa?", "aceitas": [] }
```
- Em `traduzir` e `transformar`, preencha `aceitas` com as variações corretas e comuns (ordem alternativa, sinônimos). Isso evita marcar como errado algo que está certo.
- Em `ordenar`, no máximo 10 palavras; a pontuação é ignorada.
- A `resposta` de `lacuna` e `escolher` precisa estar **idêntica** a uma das `opcoes`.

**Temas** disponíveis: veja `content/curso.json → temas`. Para criar um novo, acrescente `"chave": "Nome em português"`.
