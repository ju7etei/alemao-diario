#!/usr/bin/env python3
"""Valida todos os arquivos de conteúdo do Alemão Diário.

Uso:  python3 ferramentas/validar.py
Sai com código 0 se estiver tudo certo; caso contrário, lista os problemas e sai com 1.
A rotina diária DEVE rodar este script antes de cada commit.
"""
import json
import os
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
problemas = []
ids_cards = {}
ids_ex = set()
ARTIGOS = {"der", "die", "das", None}
TIPOS = {"ordenar", "lacuna", "escolher", "traduzir", "transformar", "ditado"}


def erro(onde, msg):
    problemas.append(f"{onde}: {msg}")


def ler(caminho):
    p = os.path.join(RAIZ, caminho)
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        erro(caminho, "arquivo não encontrado")
    except json.JSONDecodeError as e:
        erro(caminho, f"JSON inválido ({e})")
    return None


def texto(onde, obj, campo, obrigatorio=True):
    v = obj.get(campo)
    if v is None or (isinstance(v, str) and not v.strip()):
        if obrigatorio:
            erro(onde, f"campo '{campo}' vazio ou ausente")
        return False
    if not isinstance(v, str):
        erro(onde, f"campo '{campo}' deveria ser texto")
        return False
    if "ss" in v and re.search(r"\b(heisse|heisst|Strasse|gross|Fussball|weiss)\b", v):
        erro(onde, f"possível ß escrito como ss em '{v}'")
    return True


def validar_vocab(onde, vocab):
    for i, v in enumerate(vocab or []):
        o = f"{onde} vocab[{i}]"
        texto(o, v, "de")
        texto(o, v, "pt")
        if v.get("art") not in ARTIGOS:
            erro(o, f"art deve ser der/die/das/null, não {v.get('art')!r}")
        if v.get("art") and not v["de"][:1].isupper():
            erro(o, f"substantivo '{v['de']}' deveria começar com maiúscula")


def validar_card(onde, c, unidade=None):
    o = f"{onde} card {c.get('id')}"
    if not c.get("id"):
        erro(onde, "card sem id")
        return
    if c["id"] in ids_cards:
        erro(o, f"id repetido (também em {ids_cards[c['id']]})")
    ids_cards[c["id"]] = onde
    texto(o, c, "de")
    texto(o, c, "pt")
    texto(o, c, "uso", obrigatorio=False)
    validar_vocab(o, c.get("vocab"))


def validar_exercicio(onde, ex):
    o = f"{onde} exercício {ex.get('id')}"
    if not ex.get("id"):
        erro(onde, "exercício sem id")
    elif ex["id"] in ids_ex:
        erro(o, "id repetido")
    else:
        ids_ex.add(ex["id"])
    t = ex.get("tipo")
    if t not in TIPOS:
        erro(o, f"tipo inválido {t!r}")
        return
    if t in ("ordenar", "traduzir", "ditado"):
        texto(o, ex, "de")
        texto(o, ex, "pt", obrigatorio=t != "ditado")
    if t == "ordenar" and len(ex.get("de", "").split()) > 12:
        erro(o, "frase longa demais para ordenar (máx. 12 palavras)")
    if t == "lacuna":
        texto(o, ex, "frase")
        if ex.get("frase", "").count("___") != 1:
            erro(o, "a frase da lacuna deve ter exatamente um ___")
        if ex.get("resposta") not in (ex.get("opcoes") or []):
            erro(o, "a resposta precisa estar entre as opções")
    if t == "escolher":
        texto(o, ex, "pergunta")
        if ex.get("resposta") not in (ex.get("opcoes") or []):
            erro(o, "a resposta precisa estar entre as opções")
    if t == "transformar":
        texto(o, ex, "de")
        texto(o, ex, "instrucao")
        texto(o, ex, "resposta")


def validar_perguntas(onde, perguntas):
    for i, q in enumerate(perguntas or []):
        o = f"{onde} pergunta[{i}]"
        texto(o, q, "pergunta")
        ops = q.get("opcoes") or []
        if len(ops) < 2:
            erro(o, "precisa de pelo menos 2 opções")
        if not isinstance(q.get("resposta"), int) or not 0 <= q["resposta"] < len(ops):
            erro(o, "resposta deve ser o índice (0, 1, 2…) da opção certa")


def main():
    curso = ler("content/curso.json")
    if not curso:
        return
    temas = set((curso.get("temas") or {}).keys())
    vistos = set()
    for u in curso.get("unidades", []):
        if u.get("id") in vistos:
            erro("curso.json", f"unidade repetida {u.get('id')}")
        vistos.add(u.get("id"))
        if not u.get("disponivel"):
            continue
        dados = ler(u.get("arquivo", ""))
        cards = ler(u.get("cards", ""))
        if dados:
            onde = u["arquivo"]
            if not dados.get("gramatica"):
                erro(onde, "sem pontos de gramática")
            for i, g in enumerate(dados.get("gramatica", [])):
                texto(f"{onde} gramática[{i}]", g, "titulo")
                texto(f"{onde} gramática[{i}]", g, "explicacao")
            t = dados.get("texto")
            if t:
                for i, l in enumerate(t.get("linhas", [])):
                    texto(f"{onde} texto linha[{i}]", l, "de")
                validar_perguntas(f"{onde} texto", t.get("perguntas"))
            for ex in dados.get("exercicios", []):
                validar_exercicio(onde, ex)
                if ex.get("tema") and ex["tema"] not in temas:
                    erro(f"{onde} {ex.get('id')}", f"tema '{ex['tema']}' não existe em curso.json → temas")
            if len(dados.get("exercicios", [])) < 12:
                erro(onde, "a unidade deveria ter pelo menos 12 exercícios")
        if cards:
            if len(cards.get("cards", [])) < 20:
                erro(u["cards"], "a unidade deveria ter pelo menos 20 cards")
            for c in cards.get("cards", []):
                validar_card(u["cards"], c)

    extras = ler("content/cards/extras.json")
    for c in (extras or {}).get("cards", []):
        validar_card("cards/extras.json", c)

    noticias = ler("content/noticias.json")
    ids_n = set()
    for n in (noticias or {}).get("noticias", []):
        o = f"noticias.json {n.get('id')}"
        if n.get("id") in ids_n:
            erro(o, "id repetido")
        ids_n.add(n.get("id"))
        for campo in ("titulo", "titulo_pt", "data", "nivel", "tema"):
            texto(o, n, campo)
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", n.get("data", "")):
            erro(o, "data deve ser AAAA-MM-DD")
        if not n.get("paragrafos"):
            erro(o, "sem parágrafos")
        for i, p in enumerate(n.get("paragrafos", [])):
            texto(f"{o} parágrafo[{i}]", p, "de")
            texto(f"{o} parágrafo[{i}]", p, "pt")
        validar_vocab(f"{o} glossário", n.get("glossario"))
        validar_perguntas(o, n.get("perguntas"))
        for c in n.get("cards", []):
            validar_card(o, c)
        if not (n.get("fonte") or {}).get("url", "").startswith("https://"):
            erro(o, "fonte.url deve começar com https://")

    ld = ler("content/licao-do-dia.json")
    if ld:
        for ex in ld.get("exercicios") or []:
            validar_exercicio("licao-do-dia.json", ex)
        if ld.get("texto"):
            validar_perguntas("licao-do-dia.json texto", ld["texto"].get("perguntas"))

    if problemas:
        print(f"✗ {len(problemas)} problema(s):")
        for p in problemas:
            print("  -", p)
        sys.exit(1)
    print(f"✓ Conteúdo válido: {len(ids_cards)} cards, {len(ids_ex)} exercícios, {len(ids_n)} notícias.")


if __name__ == "__main__":
    main()
