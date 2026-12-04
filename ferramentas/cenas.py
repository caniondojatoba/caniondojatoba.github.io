#!/usr/bin/env python3
"""Desenhos dos passeios como arquivos: ilustracoes/cena-<passeio>.svg

A página "Serra Ricardo Franco" mostra os oito passeios em cartões. Para ela não ficar pesada no celular,
cada cartão carrega o desenho como imagem (<img loading="lazy">) em vez de repetir o desenho dentro do HTML.
Estes arquivos são cópias do desenho do topo de cada página de passeio.

Depois de mudar o desenho do topo de um passeio, rode na raiz do repositório:
    python3 ferramentas/cenas.py             grava os arquivos
    python3 ferramentas/cenas.py conferir    só confere; sai com erro se algum arquivo estiver diferente da página
"""
import os
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PASSEIOS = ['canion-do-jatoba', 'cachoeira-do-jatoba', 'cascata-dos-namorados', 'rio-guapore',
            'cachoeira-do-capivari', 'cachoeira-da-poaia', 'funil-e-samambaia', 'teresa-de-benguela']
ABRE = re.compile(r'<svg class="cena" viewBox="0 0 1080 780" preserveAspectRatio="xMid\w+ slice" aria-hidden="true" focusable="false">')


def cena(passeio):
    """o desenho do topo da página do passeio, como um arquivo SVG completo"""
    doc = open(os.path.join(RAIZ, passeio + '.html'), encoding='utf-8').read()
    i = doc.index('<main id="conteudo">')
    m = ABRE.search(doc, i, doc.index('<section class="abre', i))
    if not m:
        sys.exit(passeio + '.html: não achei o desenho do topo (<svg class="cena" ...>)')
    miolo = doc[m.end():doc.index('</svg>', m.end())]
    if '<svg' in miolo or '<script' in miolo or re.search(r'\son\w+=', miolo):
        sys.exit(passeio + '.html: o desenho do topo tem algo que não pode ir para um arquivo de imagem')
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 780" preserveAspectRatio="xMidYMid slice">' + miolo + '</svg>\n'


def main():
    conferir = sys.argv[1:] == ['conferir']
    diferentes = []
    for passeio in PASSEIOS:
        cam = os.path.join(RAIZ, 'ilustracoes', 'cena-%s.svg' % passeio)
        novo = cena(passeio)
        atual = open(cam, encoding='utf-8').read() if os.path.exists(cam) else None
        if novo != atual:
            diferentes.append(os.path.relpath(cam, RAIZ))
            if not conferir:
                open(cam, 'w', encoding='utf-8').write(novo)
    if conferir and diferentes:
        sys.exit('desenhos diferentes da página do passeio (rode python3 ferramentas/cenas.py): ' + ', '.join(diferentes))
    print('cenas: %d desenhos conferidos' % len(PASSEIOS) if conferir or not diferentes else 'cenas: gravados ' + ', '.join(diferentes))


if __name__ == '__main__':
    main()
