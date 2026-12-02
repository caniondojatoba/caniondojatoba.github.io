"""Traduções do site Cânion do Jatobá (português -> inglês e espanhol).

As páginas em português (na raiz) são a fonte. Este script:
  extrair   -> lista todos os textos traduzíveis das páginas (texto visível, alt/aria-label/title,
               data-texto/data-nome, mensagens prontas do WhatsApp e nome/descrição do JSON-LD)
               em ferramentas/traducoes/textos.json
  montar    -> gera en/*.html e es/*.html trocando cada texto pela tradução de
               ferramentas/traducoes/en.json e es.json (chave = texto em português).
               Ilustrações, estilos, scripts e estrutura ficam idênticos ao português.

Uso (na raiz do repositório):
  python3 ferramentas/i18n.py extrair
  python3 ferramentas/i18n.py montar
Depois rode: node ferramentas/previas.js   (títulos, descrições e prévias de cada idioma)

Partes marcadas com translate="no" não são traduzidas (ex.: o seletor de idiomas).
"""
import html as H
import json
import os
import re
import sys
from urllib.parse import quote, unquote

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PASTA = os.path.join(RAIZ, 'ferramentas', 'traducoes')
PAGINAS = ['index.html', 'canion-do-jatoba.html', 'cachoeira-do-jatoba.html', 'cascata-dos-namorados.html',
           'rio-guapore.html', 'cachoeira-do-capivari.html', 'cachoeira-da-poaia.html', 'funil-e-samambaia.html',
           'teresa-de-benguela.html']
IDIOMAS = {'en': 'en', 'es': 'es'}
SITE = 'https://caniondojatoba.com.br'
ATRIBUTOS = ('alt', 'title', 'aria-label', 'placeholder', 'data-texto', 'data-nome')
PROTEGIDO = re.compile(r'(<script\b[^>]*>.*?</script>|<style\b[^>]*>.*?</style>|<svg\b[^>]*>.*?</svg>|<!--.*?-->)', re.S)
TAG = re.compile(r'(<[^>]+>)')
LETRA = re.compile(r'[A-Za-zÀ-ÿ]')
WA = re.compile(r'(https://wa\.me/5565998115314\?text=)([^"]+)')


def chave(t):
    return re.sub(r'\s+', ' ', t).strip()


def percorrer(doc, ao_texto, ao_atributo, ao_wa):
    """Visita o <body> da página: textos e atributos fora de script/style/svg/comentários
    e fora de elementos com translate="no". Devolve o documento reconstruído."""
    i = doc.index('<body')
    cabeca, corpo = doc[:i], doc[i:]
    saida = []
    pilha_no = []  # profundidade das tags abertas dentro de translate="no"
    nivel = 0
    for bloco in PROTEGIDO.split(corpo):
        if not bloco:
            continue
        if PROTEGIDO.fullmatch(bloco):
            if pilha_no:
                saida.append(bloco)
                continue
            # dentro de <svg> só o <title>/<desc> seria texto; o site não usa. Mantém como está.
            saida.append(bloco)
            continue
        for tok in TAG.split(bloco):
            if not tok:
                continue
            if tok.startswith('<'):
                nome = re.match(r'</?\s*([a-zA-Z0-9]+)', tok)
                nome = nome.group(1).lower() if nome else ''
                vazia = tok.endswith('/>') or nome in ('br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'wbr')
                if tok.startswith('</'):
                    nivel -= 1
                    if pilha_no and pilha_no[-1] == nivel:
                        pilha_no.pop()
                    saida.append(tok)
                    continue
                if not pilha_no and 'translate="no"' not in tok:
                    def atr(m):
                        n, v = m.group(1), m.group(2)
                        if n in ATRIBUTOS and LETRA.search(v):
                            return f' {n}="{ao_atributo(H.unescape(v), n, nome)}"'
                        return m.group(0)
                    tok = re.sub(r'\s([a-zA-Z-]+)="([^"]*)"', atr, tok)
                    tok = WA.sub(lambda m: m.group(1) + ao_wa(unquote(m.group(2))), tok)
                elif 'translate="no"' in tok and not vazia:
                    pilha_no.append(nivel)
                if not vazia:
                    nivel += 1
                saida.append(tok)
            else:
                if pilha_no or not LETRA.search(tok):
                    saida.append(tok)
                    continue
                ini = re.match(r'\s*', tok).group(0)
                fim = re.search(r'\s*$', tok).group(0)
                miolo = tok[len(ini):len(tok) - len(fim)] if fim else tok[len(ini):]
                saida.append(ini + ao_texto(H.unescape(miolo)) + fim)
    return cabeca + ''.join(saida)


def ld_textos(doc):
    """(chave, texto) traduzíveis do JSON-LD: nome do passeio e descrição da empresa."""
    out = []
    for js in re.findall(r'<script type="application/ld\+json">(.*?)</script>', doc, re.S):
        d = json.loads(js)
        if d.get('@type') == 'TouristTrip':
            out.append(d['name'])
            out.append(d['provider']['description'])
        elif d.get('@type') == 'LocalBusiness':
            out.append(d['description'])
    return out


def extrair():
    textos = {}
    for pg in PAGINAS + ['404.html']:
        doc = open(os.path.join(RAIZ, pg), encoding='utf-8').read()

        def anota(t, tipo, onde):
            k = chave(t)
            e = textos.setdefault(k, {'texto': k, 'tipos': [], 'paginas': []})
            if tipo not in e['tipos']:
                e['tipos'].append(tipo)
            if pg not in e['paginas']:
                e['paginas'].append(pg)
            if onde and 'onde' not in e:
                e['onde'] = onde
            return t

        percorrer(doc, lambda t: anota(t, 'texto', ''), lambda v, n, tag: anota(v, 'atributo', f'{tag}[{n}]'),
                  lambda t: anota(t, 'whatsapp', 'mensagem pronta do WhatsApp (manter as quebras de linha \\n)'))
        for t in ld_textos(doc):
            anota(t, 'json-ld', 'dados para o Google (JSON-LD)')
    os.makedirs(PASTA, exist_ok=True)
    lista = sorted(textos.values(), key=lambda e: (len(e['paginas']) == 1, e['paginas'][0], e['texto']))
    json.dump(lista, open(os.path.join(PASTA, 'textos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{len(lista)} textos únicos em {len(PAGINAS) + 1} páginas -> {os.path.relpath(PASTA, RAIZ)}/textos.json')


def montar():
    textos = {e['texto'] for e in json.load(open(os.path.join(PASTA, 'textos.json'), encoding='utf-8'))}
    for lang in IDIOMAS:
        dic = json.load(open(os.path.join(PASTA, f'{lang}.json'), encoding='utf-8'))
        faltam = sorted(t for t in textos if t not in dic or not str(dic[t]).strip())
        if faltam:
            sys.exit(f'[{lang}] faltam {len(faltam)} traduções, ex.: {faltam[:5]}')
        os.makedirs(os.path.join(RAIZ, lang), exist_ok=True)

        def tr(t):
            return dic[chave(t)]

        for pg in PAGINAS:
            doc = open(os.path.join(RAIZ, pg), encoding='utf-8').read()
            novo = percorrer(doc,
                             lambda t: H.escape(tr(t), quote=False),
                             lambda v, n, tag: H.escape(tr(v), quote=True),
                             lambda t: quote(tr(t), safe=''))
            novo = novo.replace('<html lang="pt-BR">', f'<html lang="{lang}">', 1)
            # endereços próprios desta versão (canonical/og:url/JSON-LD); previas.js completa o resto do <head>
            url_pt = SITE + '/' + ('' if pg == 'index.html' else pg)
            url_lang = f'{SITE}/{lang}/' + ('' if pg == 'index.html' else pg)
            novo = novo.replace(f'<link rel="canonical" href="{url_pt}">', f'<link rel="canonical" href="{url_lang}">')

            def ld(m):
                d = json.loads(m.group(2))
                if d.get('@type') == 'TouristTrip':
                    d['name'] = tr(d['name'])
                    d['provider']['description'] = tr(d['provider']['description'])
                    d['url'] = url_lang
                    d['offers']['url'] = url_lang
                    d['inLanguage'] = lang
                elif d.get('@type') == 'LocalBusiness':
                    d['description'] = tr(d['description'])
                    d['url'] = url_lang
                return m.group(1) + json.dumps(d, ensure_ascii=False) + m.group(3)
            novo = re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', ld, novo, flags=re.S)
            # seletor de idiomas: marca o idioma atual
            novo = re.sub(r'(<a [^>]*class="lingua[^"]*"[^>]*hreflang=")([^"]+)("[^>]*?)( aria-current="page")?>',
                          lambda m: m.group(1) + m.group(2) + m.group(3) + (' aria-current="page"' if m.group(2) == lang else '') + '>',
                          novo)
            open(os.path.join(RAIZ, lang, pg), 'w', encoding='utf-8').write(novo)
        print(f'{lang}: {len(PAGINAS)} páginas montadas')
    sitemap()


def sitemap():
    """sitemap.xml com as 27 páginas e as versões de cada uma nos outros idiomas."""
    versoes = [('pt-BR', ''), ('en', 'en/'), ('es', 'es/')]
    url = lambda pasta, pg: f'{SITE}/{pasta}' + ('' if pg == 'index.html' else pg)
    linhas = ['<?xml version="1.0" encoding="UTF-8"?>',
              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for _, pasta in versoes:
        for pg in PAGINAS:
            linhas.append(f'  <url><loc>{url(pasta, pg)}</loc>')
            for hl, p2 in versoes:
                linhas.append(f'    <xhtml:link rel="alternate" hreflang="{hl}" href="{url(p2, pg)}"/>')
            linhas.append(f'    <xhtml:link rel="alternate" hreflang="x-default" href="{url("", pg)}"/>')
            linhas.append('  </url>')
    linhas.append('</urlset>')
    open(os.path.join(RAIZ, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(linhas) + '\n')
    print(f'sitemap.xml: {len(versoes) * len(PAGINAS)} endereços')


if __name__ == '__main__':
    {'extrair': extrair, 'montar': montar}[sys.argv[1]]()
