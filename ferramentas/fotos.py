#!/usr/bin/env python3
# Fotos reais do site: gera as versões leves de cada foto a partir do original.
#
# O que faz: para cada foto da tabela FOTOS, lê o original em ferramentas/fotos-originais/ e grava em fotos/
# três larguras (480, 720 e 900 px) em dois formatos (AVIF, bem mais leve, e JPEG, para navegador antigo). O navegador escolhe sozinho o menor
# arquivo que ele entende (as páginas usam <picture>). Também mostra o "borrão" de espera: uma miniatura de
# poucos bytes que as páginas trazem embutida para aparecer enquanto a foto de verdade não chega.
#
# Como usar (na raiz do repositório, com Python 3 e a biblioteca Pillow com AVIF):
#   python3 ferramentas/fotos.py            gera os arquivos que faltam ou mudaram
#   python3 ferramentas/fotos.py conferir   só confere se fotos/ está igual ao que a ferramenta gera
#                                            (compara byte a byte: com outra versão do Pillow pode acusar
#                                            diferença sem nada estar errado; nesse caso, olhe as fotos)
#   python3 ferramentas/fotos.py borrao     mostra a miniatura embutida de cada foto
#
# Regras das fotos (veja também o README): só entra foto com autorização de quem tirou; nada de foto com
# pessoas (exceção só se o dono pedir e quem aparece autorizar); o crédito aparece na legenda da foto; data na
# legenda só quando foi confirmada.
#
# Cuidados com o original: os arquivos de fotos/ saem sem os dados da câmera (sem EXIF e sem GPS), mas a pasta
# ferramentas/fotos-originais/ também vai ao ar, com o original inteiro. Por isso a ferramenta para e avisa se o
# original trouxer a localização (GPS) gravada, nos dados da câmera (EXIF) ou no XMP: tire a localização da foto
# antes de guardar. Foto que vem direto
# da câmera do celular costuma estar gravada "deitada", com um aviso para girar, e às vezes com um perfil de cor
# próprio (iPhone: Display P3): a ferramenta endireita a foto e converte a cor para sRGB, o padrão da web.
#
# Ajuste de luz: foto de cachoeira em dia nublado costuma sair escura, porque a câmera segura a exposição para a
# água branca não estourar. Cada foto pode ter "luz" (clareia os tons médios; preto e branco ficam onde estão) e
# "cor" (um pouco mais de cor, para o clareamento não deixar a foto lavada). É o mesmo ajuste que qualquer celular
# faz em "editar foto"; nada de filtro, de retoque nem de mudar o que a foto mostra. 1 = sem ajuste. O original
# guardado em ferramentas/fotos-originais/ nunca é alterado.
import base64, io, os, sys
from PIL import Image, ImageCms, ImageEnhance, ImageOps

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGINAIS = os.path.join(RAIZ, 'ferramentas', 'fotos-originais')
SAIDA = os.path.join(RAIZ, 'fotos')
LARGURAS = (480, 720, 900)
# qualidade de cada formato (escolhidas olhando a foto de perto: a água e a pedra não podem "empastar").
# WebP ficou de fora de propósito: nesta foto ele pesava quase o mesmo que o JPEG.
QUALIDADE = {'avif': 46, 'jpg': 66}
FOTOS = [
    # nome (sem extensão), quem tirou, quando (ano-mês; None = não confirmado), ajuste de luz e de cor (veja acima)
    {'nome': 'cachoeira-do-jatoba', 'credito': 'Victor', 'quando': None, 'luz': 1.05, 'cor': 1.05},  # data não confirmada
]


def abre(f):
    im = Image.open(os.path.join(ORIGINAIS, f['nome'] + '.jpg'))
    im.load()
    with open(os.path.join(ORIGINAIS, f['nome'] + '.jpg'), 'rb') as arq:
        bruto = arq.read()
    gps = im.getexif().get_ifd(0x8825)
    # latitude ou longitude nos dados da câmera (EXIF) ou escritas como texto no XMP
    if 2 in gps or 4 in gps or b'GPSLatitude' in bruto or b'GPSLongitude' in bruto:
        sys.exit('%s.jpg traz a localização (GPS) gravada, e a pasta ferramentas/fotos-originais/ é pública: '
                 'tire a localização da foto antes de guardar o original' % f['nome'])
    im = ImageOps.exif_transpose(im)  # endireita a foto antes de os dados da câmera irem embora
    perfil = im.info.get('icc_profile')
    im = im.convert('RGB')
    if perfil:  # original com perfil de cor próprio vira sRGB; sem isso o JPEG e o AVIF sairiam com cores diferentes
        im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(perfil)), ImageCms.createProfile('sRGB'), outputMode='RGB')
    im.info.pop('icc_profile', None)
    im.info.pop('exif', None)
    return ajusta(im, f.get('luz', 1), f.get('cor', 1))


def ajusta(im, luz, cor):
    """clareia os tons médios (curva de gama) e reforça um pouco a cor"""
    if luz != 1:
        curva = [round(255 * (i / 255) ** (1 / luz)) for i in range(256)]
        im = im.point(curva * 3)
    if cor != 1:
        im = ImageEnhance.Color(im).enhance(cor)
    return im


def reduz(im, largura):
    if im.width == largura:
        return im.copy()
    altura = round(im.height * largura / im.width)
    return im.resize((largura, altura), Image.LANCZOS)


def codifica(im, formato):
    b = io.BytesIO()
    if formato == 'avif':
        im.save(b, 'AVIF', quality=QUALIDADE['avif'], speed=2)
    else:
        im.save(b, 'JPEG', quality=QUALIDADE['jpg'], optimize=True, progressive=True, subsampling='4:2:0')
    return b.getvalue()


def borrao(im):
    """miniatura de espera (vai embutida na página como data:)"""
    mini = im.resize((18, round(18 * im.height / im.width)), Image.LANCZOS)
    b = io.BytesIO()
    mini.save(b, 'JPEG', quality=42, optimize=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode('ascii')


def arquivos():
    """nome do arquivo -> bytes, para todas as fotos"""
    saida = {}
    for f in FOTOS:
        im = abre(f)
        assert im.width >= max(LARGURAS), 'o original de %s é menor que %d px de largura' % (f['nome'], max(LARGURAS))
        for w in LARGURAS:
            r = reduz(im, w)
            for fmt in ('avif', 'jpg'):
                saida['%s-%d.%s' % (f['nome'], w, fmt)] = codifica(r, fmt)
    return saida


def main():
    modo = sys.argv[1] if len(sys.argv) > 1 else 'gerar'
    if modo == 'borrao':
        for f in FOTOS:
            print(f['nome'], borrao(abre(f)))
        return 0
    novos = arquivos()
    os.makedirs(SAIDA, exist_ok=True)
    diferentes = []
    for nome, dados in sorted(novos.items()):
        cam = os.path.join(SAIDA, nome)
        igual = os.path.exists(cam) and open(cam, 'rb').read() == dados
        if not igual:
            diferentes.append(nome)
            if modo != 'conferir':
                open(cam, 'wb').write(dados)
        print('%-34s %7.1f KB%s' % (nome, len(dados) / 1024, '' if igual else ('  DIFERENTE' if modo == 'conferir' else '  gravado')))
    sobrando = sorted(n for n in os.listdir(SAIDA) if n not in novos and not n.startswith('.'))
    if sobrando:
        print('arquivos em fotos/ que a ferramenta não conhece:', ', '.join(sobrando))
    if modo == 'conferir':
        if diferentes or sobrando:
            print('NÃO CONFERE: rode python3 ferramentas/fotos.py')
            return 1
        print('fotos: tudo confere (%d arquivos)' % len(novos))
    return 0


if __name__ == '__main__':
    sys.exit(main())
