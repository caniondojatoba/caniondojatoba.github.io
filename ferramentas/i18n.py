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

O montar também troca, no texto visível das páginas em português, o espaço de "R$ 150", "5 km"
e "km 17" por &nbsp; (espaço que não quebra a linha). Ao procurar um texto no HTML, lembre disso.

Partes marcadas com translate="no", ou já escritas em outro idioma (lang="en", lang="es"),
não são traduzidas (ex.: o seletor de idiomas e as linhas em inglês/espanhol da página 404).

Tradução específica de uma página: quando o mesmo texto em português precisa de outra tradução
num lugar só (ex.: o adesivo "TRILHA / DIFÍCIL" da Poaia, que em inglês fica "HARD / HIKE"),
acrescente em en.json/es.json a chave "pagina.html#N::texto", onde N é a ocorrência do texto
naquela página (1 = a primeira). O montar para com erro se uma dessas chaves deixar de ser usada.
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
           'teresa-de-benguela.html', 'como-chegar.html', 'pousada.html',
           'quem-e-o-victor.html', 'natureza-viva.html', 'como-reservar.html', 'antes-de-ir.html',
           'serra-ricardo-franco.html']
IDIOMAS = {'en': 'en', 'es': 'es'}
SITE = 'https://caniondojatoba.com.br'
ATRIBUTOS = ('alt', 'title', 'aria-label', 'placeholder', 'data-texto', 'data-nome')
# Verificação do site no Google Search Console (propriedade https://caniondojatoba.com.br/). Fica no <head> da página
# inicial, exatamente como o Google forneceu. NÃO REMOVER: sem ela o Google perde a verificação. O montar recoloca se sumir.
GOOGLE = '<meta name="google-site-verification" content="szkSrkwYu1fIdq66Hipv5yEO1QfPv5MUyZg86yhxHIc" />'
PROTEGIDO = re.compile(r'(<script\b[^>]*>.*?</script>|<style\b[^>]*>.*?</style>|<svg\b[^>]*>.*?</svg>|<!--.*?-->)', re.S)
TAG = re.compile(r'(<[^>]+>)')
LETRA = re.compile(r'[A-Za-zÀ-ÿ]')
# mensagens prontas do WhatsApp: as do Victor e a do Elton Carvalho, que criou o site (assinatura no rodapé e no menu)
WA = re.compile(r'(https://wa\.me/(?:5565998115314|5591985372956)\?text=)([^"]+)')
INTOCAVEL = re.compile(r'\s(translate="no"|lang="(?!pt)[^"]*")')  # não traduzir este elemento nem o que há dentro


def chave(t):
    return re.sub(r'\s+', ' ', t).strip()


def nb(t):
    """Espaço que não quebra (&nbsp;) entre R$ e o valor, entre número e unidade ("5 km", "500 m",
    "8 am") e em "km 17", para a linha não quebrar no meio. t = texto já em HTML. Pode repetir."""
    t = re.sub(r'R\$[ \u00a0](?=\d)', 'R$&nbsp;', t)
    t = re.sub(r'(?<=\d)[ \u00a0](?=(?:km|m|am|pm)\b)', '&nbsp;', t)
    t = re.sub(r'(?i)(?<=\bkm)[ \u00a0](?=\d)', '&nbsp;', t)
    return t.replace('\u00a0', '&nbsp;')


def verificacao_google():
    """Garante a tag do Search Console no <head> da página inicial (as versões en/ e es/ herdam o <head> dela)."""
    cam = os.path.join(RAIZ, 'index.html')
    doc = open(cam, encoding='utf-8').read()
    cabeca = doc[:doc.index('<body')]
    if GOOGLE in cabeca:
        return
    if 'google-site-verification' in cabeca:
        sys.exit('index.html tem uma tag google-site-verification diferente da registrada em ferramentas/i18n.py (GOOGLE). Confira qual vale.')
    m = re.search(r'<meta name="viewport"[^>]*>', doc)
    if not m:
        sys.exit('index.html sem <meta name="viewport">: não sei onde recolocar a tag do Google.')
    open(cam, 'w', encoding='utf-8').write(doc[:m.end()] + '\n' + GOOGLE + doc[m.end():])
    print('index.html: tag de verificação do Google recolocada no <head>')


def tipografia():
    """Aplica nb() ao texto visível das páginas em português (a fonte). O montar chama isto antes
    de gerar /en e /es; rodar de novo não muda nada."""
    mudou = 0
    for pg in PAGINAS + ['404.html']:
        cam = os.path.join(RAIZ, pg)
        doc = open(cam, encoding='utf-8').read()
        i = doc.index('<body')
        partes = []
        for bloco in PROTEGIDO.split(doc[i:]):
            if bloco and not PROTEGIDO.fullmatch(bloco):
                bloco = ''.join(tok if tok.startswith('<') else nb(tok) for tok in TAG.split(bloco))
            partes.append(bloco or '')
        novo = doc[:i] + ''.join(partes)
        if novo != doc:
            open(cam, 'w', encoding='utf-8').write(novo)
            mudou += 1
    print(f'tipografia: {mudou} páginas em português ajustadas')


def percorrer(doc, ao_texto, ao_atributo, ao_wa):
    """Visita o <body> da página: textos e atributos fora de script/style/svg/comentários
    e fora de elementos com translate="no". Devolve o documento reconstruído."""
    i = doc.index('<body')
    cabeca, corpo = doc[:i], doc[i:]
    saida = []
    pilha_no = []  # profundidade das tags abertas dentro de translate="no"
    nivel = 0

    def atributos(tok, nome):
        def atr(m):
            n, v = m.group(1), m.group(2)
            if n in ATRIBUTOS and LETRA.search(v):
                return f' {n}="{ao_atributo(H.unescape(v), n, nome)}"'
            return m.group(0)
        tok = re.sub(r'\s([a-zA-Z-]+)="([^"]*)"', atr, tok)
        return WA.sub(lambda m: m.group(1) + ao_wa(unquote(m.group(2))), tok)

    for bloco in PROTEGIDO.split(corpo):
        if not bloco:
            continue
        if PROTEGIDO.fullmatch(bloco):
            # script/style/comentário ficam como estão. Das ilustrações (<svg>) só se traduz o
            # aria-label/title da tag de abertura (ex.: o mapa com role="img"); o desenho não muda.
            if bloco.startswith('<svg') and not pilha_no:
                abre = re.match(r'<svg\b[^>]*>', bloco).group(0)
                if not INTOCAVEL.search(abre):
                    bloco = atributos(abre, 'svg') + bloco[len(abre):]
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
                if not pilha_no and not INTOCAVEL.search(tok):
                    tok = atributos(tok, nome)
                elif INTOCAVEL.search(tok) and not vazia:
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
    """Textos traduzíveis do JSON-LD: nome do passeio, descrição e faixa de preço da empresa."""
    out = []
    for js in re.findall(r'<script type="application/ld\+json">(.*?)</script>', doc, re.S):
        d = json.loads(js)
        if d.get('@type') == 'TouristTrip':
            out.append(d['name'])
            d = d['provider']
        elif d.get('@type') not in ('LocalBusiness', 'LodgingBusiness'):
            continue
        out.append(d['description'])
        for campo in ('priceRange', 'paymentAccepted', 'areaServed'):
            if d.get(campo):
                out.append(d[campo])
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
    verificacao_google()
    tipografia()
    extrair()  # parte sempre das páginas atuais: esquecer o "extrair" não deixa en/ pela metade
    textos = {e['texto'] for e in json.load(open(os.path.join(PASTA, 'textos.json'), encoding='utf-8'))}
    dics = {lang: json.load(open(os.path.join(PASTA, f'{lang}.json'), encoding='utf-8')) for lang in IDIOMAS}
    for lang, dic in dics.items():  # confere todos os idiomas antes de gravar qualquer página
        faltam = sorted(t for t in textos if t not in dic or not str(dic[t]).strip())
        if faltam:
            sys.exit(f'[{lang}] faltam {len(faltam)} traduções, ex.: {faltam[:5]}')
    for lang in IDIOMAS:
        dic = dics[lang]
        os.makedirs(os.path.join(RAIZ, lang), exist_ok=True)
        usadas = set()

        def tr(t):
            return dic[chave(t)]

        for pg in PAGINAS:
            doc = open(os.path.join(RAIZ, pg), encoding='utf-8').read()
            vistas = {}

            def tr_pg(t):
                """tradução do texto nesta página, respeitando as chaves "pagina.html#N::texto"."""
                k = chave(t)
                vistas[k] = vistas.get(k, 0) + 1
                propria = f'{pg}#{vistas[k]}::{k}'
                if propria in dic:
                    usadas.add(propria)
                    return dic[propria]
                return dic[k]

            novo = percorrer(doc,
                             lambda t: nb(H.escape(tr_pg(t), quote=False)),
                             lambda v, n, tag: H.escape(tr_pg(v), quote=True),
                             lambda t: quote(tr_pg(t), safe=''))
            novo = novo.replace('<html lang="pt-BR">', f'<html lang="{lang}">', 1)
            # telefone com o código do país para quem lê de fora do Brasil
            novo = novo.replace('>(65) 99811-5314<', '>+55 65 99811-5314<')
            novo = novo.replace('>(91) 98537-2956<', '>+55 91 98537-2956<')  # o do Elton, na assinatura de quem fez o site
            # endereços próprios desta versão (canonical/og:url/JSON-LD); previas.js completa o resto do <head>
            url_pt = SITE + '/' + ('' if pg == 'index.html' else pg)
            url_lang = f'{SITE}/{lang}/' + ('' if pg == 'index.html' else pg)
            novo = novo.replace(f'<link rel="canonical" href="{url_pt}">', f'<link rel="canonical" href="{url_lang}">')

            def ld(m):
                d = json.loads(m.group(2))
                empresa = None
                if d.get('@type') == 'TouristTrip':
                    d['name'] = tr(d['name'])
                    d['url'] = url_lang
                    d['offers']['url'] = url_lang
                    empresa = d['provider']
                    empresa['url'] = f'{SITE}/{lang}/'
                elif d.get('@type') in ('LocalBusiness', 'LodgingBusiness'):
                    d['url'] = url_lang
                    empresa = d
                if empresa:
                    empresa['description'] = tr(empresa['description'])
                    for campo in ('priceRange', 'paymentAccepted', 'areaServed'):
                        if empresa.get(campo):
                            empresa[campo] = tr(empresa[campo])
                return m.group(1) + json.dumps(d, ensure_ascii=False) + m.group(3)
            novo = re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', ld, novo, flags=re.S)
            # seletor de idiomas: marca o idioma atual
            novo = re.sub(r'(<a [^>]*class="lingua[^"]*"[^>]*hreflang=")([^"]+)("[^>]*?)( aria-current="page")?>',
                          lambda m: m.group(1) + m.group(2) + m.group(3) + (' aria-current="page"' if m.group(2) == lang else '') + '>',
                          novo)
            open(os.path.join(RAIZ, lang, pg), 'w', encoding='utf-8').write(novo)
        sem_uso = sorted(k for k in dic if '::' in k and k not in usadas)
        if sem_uso:
            sys.exit(f'[{lang}] traduções específicas que não casaram com nenhum texto (a página mudou?): {sem_uso}')
        print(f'{lang}: {len(PAGINAS)} páginas montadas')
    sitemap()


def sitemap():
    """sitemap.xml com todas as páginas da lista PAGINAS nos três idiomas e as versões de cada uma nos outros."""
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
    {'extrair': extrair, 'montar': montar, 'tipografia': tipografia}[sys.argv[1]]()
