// Prévias de compartilhamento (WhatsApp, Instagram, Facebook) do site Cânion do Jatobá.
//
// O que faz:
//   1. Desenha uma imagem 1200x630 para cada página (previas/<página>.jpg), no estilo ilustrado
//      do site: a ilustração do topo da página do passeio, o nome e o preço.
//   2. Atualiza no <head> de cada página: <title>, descrição, og:title, og:description, og:image
//      (+ largura, altura e texto alternativo), og:url, og:type, og:site_name, og:locale,
//      twitter:card e a descrição/imagem do JSON-LD do passeio.
//
// Como usar (na raiz do repositório, com Node e Playwright/Chromium instalados):
//   node ferramentas/previas.js
// Rode de novo sempre que mudar preço, título ou descrição de um passeio (edite a tabela PAGINAS abaixo;
// as versões em inglês e espanhol ficam em ferramentas/traducoes/previas.json).
// Idiomas: português na raiz, inglês em /en/ e espanhol em /es/ (geradas por ferramentas/i18n.py montar).
// A página inicial abre com uma foto real, mas a prévia dela continua desenhada: o desenho fica em
// ferramentas/previa-inicio.html ("desenhoDe" na tabela PAGINAS).

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RAIZ = path.resolve(__dirname, '..');
const SITE = 'https://caniondojatoba.com.br';
const CHAPEU = 'PASSEIO COM O GUIA VICTOR · VILA BELA-MT';
const INICIO_PT = 'Trilhas, cachoeiras e o Rio Guaporé com o guia Victor';
// illustrations referenced as /ilustracoes/x.svg are inlined as data URIs, because the share image is rendered without a server
const ROSTO = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(RAIZ, 'ilustracoes', 'victor-rosto.svg')).toString('base64');
const embute = html => html.replace(/src="\/ilustracoes\/([a-z0-9-]+\.svg)"/g, (m, a) => 'src="data:image/svg+xml;base64,' + fs.readFileSync(path.join(RAIZ, 'ilustracoes', a)).toString('base64') + '"');

const PAGINAS = [
  { arquivo: 'index.html', cena: 'translateY(92px) scale(1.03)', chapeu: 'SERRA RICARDO FRANCO · VILA BELA-MT', desenhoDe: 'ferramentas/previa-inicio.html',
    titulo: 'Cânion do Jatobá | Guia Victor na Serra Ricardo Franco, Vila Bela-MT',
    descricao: 'Cânion do Jatobá, cachoeiras e trilhas na Serra Ricardo Franco e barco no Rio Guaporé com o guia Victor, em Vila Bela-MT. 8 passeios a partir de R$ 120.',
    alt: 'Ilustração do Cânion do Jatobá com o guia Victor: trilhas, cachoeiras e Rio Guaporé em Vila Bela-MT' },
  { arquivo: 'canion-do-jatoba.html', preco: 'R$ 150 por pessoa + R$ 20 de entrada', cena: 'translateY(92px) scale(1.03)',
    titulo: 'Cânion do Jatobá, Vila Bela-MT: trilha leve | Guia Victor',
    descricao: 'Trilha leve no Cânion do Jatobá: 5 km ida e volta, banho em água cristalina e azul-turquesa na temporada. Vai criança. R$ 150 + R$ 20 de entrada.', nome: 'Cânion do Jatobá' },
  { arquivo: 'cachoeira-do-jatoba.html', preco: 'R$ 250 por pessoa + R$ 20 de entrada',
    titulo: 'Cachoeira do Jatobá: trilha mais difícil de Vila Bela-MT',
    descricao: 'A trilha mais difícil de Vila Bela: 12 km, subida com corda, Cachoeira dos Macacos e banho no alto da cachoeira. Só adultos. R$ 250 + R$ 20. Reserve já.', nome: 'Cachoeira do Jatobá' },
  { arquivo: 'cascata-dos-namorados.html', preco: 'R$ 120 por pessoa · sem taxa de entrada',
    titulo: 'Cascata dos Namorados, Vila Bela-MT: fácil | Guia Victor',
    descricao: 'Trilha plana de 3,6 km, ida e volta, até a Cascata dos Namorados e a Cascatinha, em Vila Bela-MT. Vai criança. R$ 120, sem taxa. Reserve pelo WhatsApp.', nome: 'Cascata dos Namorados' },
  { arquivo: 'rio-guapore.html', preco: 'R$ 250 por pessoa · barco incluso', seloMinX: 893,
    titulo: 'Passeio de barco no Rio Guaporé, Vila Bela-MT | Guia Victor',
    descricao: 'Fim de tarde de barco no Rio Guaporé, com pôr do sol e chance de ver boto, araras e macacos. R$ 250 com barco; de 5 a 10 anos paga meia. Reserve já.', nome: 'Rio Guaporé' },
  { arquivo: 'cachoeira-do-capivari.html', preco: 'R$ 150 por pessoa + R$ 20 de entrada', extra: 'Com a Trilha do Cipó: R$ 250 + R$ 20 de entrada', cena: 'translateY(60px) scale(1.03)',
    titulo: 'Cachoeira do Capivari em Vila Bela-MT | Guia Victor',
    descricao: 'De novembro ao começo de junho, o carro para de frente para a cachoeira: vai criança e idoso. R$ 150 + R$ 20. Na seca, só com a Trilha do Cipó: R$ 250 + R$ 20.', nome: 'Cachoeira do Capivari' },
  { arquivo: 'cachoeira-da-poaia.html', preco: 'R$ 200 por pessoa · sem taxa de entrada',
    titulo: 'Cachoeira da Poaia, Vila Bela-MT: difícil | Guia Victor',
    descricao: 'A 2ª trilha mais difícil de Vila Bela: 10 km com piscinas naturais, quedas d\'água e o mirante da Cascata dos Namorados. R$ 200, sem taxa. Reserve já.', nome: 'Cachoeira da Poaia' },
  { arquivo: 'funil-e-samambaia.html', preco: 'R$ 200 por pessoa + R$ 20 de entrada',
    titulo: 'Cachoeiras do Funil e Samambaia, Vila Bela-MT | Guia Victor',
    descricao: 'Trilha moderada de 8 km, ida e volta, pela Cachoeira do Funil e pela Cachoeira da Samambaia, em Vila Bela-MT. R$ 200 + R$ 20. Reserve pelo WhatsApp.', nome: 'Funil e Samambaia' },
  { arquivo: 'teresa-de-benguela.html', preco: 'R$ 230 por pessoa · sem taxa de entrada', cena: 'translateY(45px) scale(1.03)',
    titulo: 'Cachoeira Teresa de Benguela, Vila Bela-MT | Guia Victor',
    descricao: '4 km de trilha, 2 de subida, até a Cachoeira Teresa de Benguela, a Cachoeira do Encanto e o Poço do Amor, em Vila Bela-MT. R$ 230, sem taxa. Reserve já.', nome: 'Teresa de Benguela' },

  { arquivo: 'como-chegar.html', preco: 'Rodovia MT-199, km 17 · Vila Bela-MT', chapeu: 'ENDEREÇO E MAPA', cena: 'translateY(46px) scale(1.05)', fundo: '#bfe8ea', seloMinX: 950,
    titulo: 'Como chegar à Pousada Cânion do Jatobá, Vila Bela-MT',
    descricao: 'Endereço, mapa e dicas para chegar à Pousada Cânion do Jatobá, na Rodovia MT-199, km 17, em Vila Bela da Santíssima Trindade (MT). Abra no Google Maps.', nome: 'Como chegar',
    alt: 'Mapa ilustrado: a Pousada Cânion do Jatobá fica no km 17 da MT-199, em Vila Bela da Santíssima Trindade (MT)' },
  { arquivo: 'pousada.html', preco: 'R$ 250 o quarto de casal, com café da manhã', chapeu: 'HOSPEDAGEM · VILA BELA-MT', cenaDe: 'como-chegar.html', cena: 'translateY(46px) scale(1.05)', fundo: '#bfe8ea', seloMinX: 950,
    titulo: 'Pousada Cânion do Jatobá em Vila Bela-MT, com café da manhã',
    descricao: 'Pousada ao pé da Serra Ricardo Franco, em Vila Bela-MT: quarto de casal com café da manhã por R$ 250. Banheiro, ar e Wi-Fi; criança até 12 anos não paga.', nome: 'Pousada Cânion do Jatobá',
    alt: 'Ilustração da Pousada Cânion do Jatobá, em Vila Bela-MT: R$ 250 o quarto de casal, com café da manhã' },

  // páginas de informação (abertas pelo menu lateral): sem preço; "h1" troca o título só na imagem, quando o da página é comprido
  { arquivo: "quem-e-o-victor.html", preco: "Grupos fechados de até 12 pessoas", chapeu: "GUIA LOCAL · VILA BELA-MT", cena: "translateY(92px) scale(1.03)",
    titulo: "Quem é o Victor, guia local em Vila Bela-MT",
    descricao: "Conheça o Victor, guia local em Vila Bela da Santíssima Trindade (MT). Ele leva grupos fechados de até 12 pessoas a trilhas, cachoeiras e ao Rio Guaporé.", nome: "Quem é o Victor",
    alt: "Ilustração do Cânion do Jatobá: o Victor, guia local em Vila Bela-MT, leva grupos fechados de até 12 pessoas" },
  { arquivo: "natureza-viva.html", preco: "Araras, tucanos e papagaios", chapeu: "AVES DA REGIÃO · VILA BELA-MT", cena: "translateY(92px) scale(1.03)",
    titulo: "Natureza viva em Vila Bela-MT: araras, tucanos e papagaios",
    descricao: "Em Vila Bela da Santíssima Trindade (MT), a Amazônia encontra o Cerrado. Veja cinco aves da região, como a arara-vermelha-grande e o tucanuçu.", nome: "Natureza viva",
    alt: "Ilustração do Cânion do Jatobá, em Vila Bela-MT, região de araras, tucanos e papagaios" },
  { arquivo: "como-reservar.html", preco: "A vaga fica garantida com 50% de sinal", chapeu: "RESERVA PELO WHATSAPP", cena: "translateY(46px) scale(1.05)", fundo: "#bfe8ea", seloMinX: 950, h1: "Como <span class=\"hl\">reservar</span>",
    titulo: "Como reservar passeios em Vila Bela-MT | Guia Victor",
    descricao: "Reserve pelo WhatsApp com o guia Victor, em Vila Bela-MT: escolha o passeio e a data e garanta a vaga com 50% de sinal. Grupos fechados de até 12 pessoas.", nome: "Como funciona a reserva",
    alt: "Ilustração: como funciona a reserva dos passeios com o guia Victor, em Vila Bela-MT" },
  { arquivo: "antes-de-ir.html", preco: "O que levar, criança, pagamento e mais", chapeu: "PERGUNTAS FREQUENTES", cena: "translateY(46px) scale(1.05)", fundo: "#bfe8ea", seloMinX: 950,
    titulo: "Antes de ir: o que levar e dúvidas comuns | Cânion do Jatobá",
    descricao: "O que levar, se criança pode ir, quando é a temporada, como pagar, se pega celular e em que idioma é o passeio: tire as dúvidas antes de ir a Vila Bela-MT.", nome: "Antes de ir",
    alt: "Ilustração: perguntas frequentes sobre os passeios com o guia Victor, em Vila Bela-MT" },
  { arquivo: "serra-ricardo-franco.html", preco: "Cânion, cachoeiras e trilhas com guia local", chapeu: "ONDE FICAM OS PASSEIOS · VILA BELA-MT", cena: "translateY(40px) scale(1.03)",
    titulo: "Serra Ricardo Franco: cachoeiras e cânion em Vila Bela-MT",
    descricao: "Conheça a Serra Ricardo Franco, em Vila Bela-MT: Cânion do Jatobá, cachoeiras e trilhas com o guia local Victor. Veja os passeios, quando ir e como chegar.", nome: "Serra Ricardo Franco",
    alt: "Ilustração da Serra Ricardo Franco, em Vila Bela-MT: paredão de pedra com cachoeiras, mata e uma trilha" },
];

const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ler = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

function pedacos(html, arquivo) {
  const css = ((html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '').replace(/url\(\/fontes\/([a-z0-9-]+\.woff2)\)/g, (m, a) => 'url(data:font/woff2;base64,' + fs.readFileSync(path.join(RAIZ, 'fontes', a)).toString('base64') + ')');
  const i = html.search(/<div class="hero[ "]/), j = html.indexOf('<section class="abre', i);
  const h1 = (html.match(/<h1 class="titulo">([\s\S]*?)<\/h1>/) || [])[1]
  const h1Limpo = h1 && h1.replace(/<span class="sub">[\s\S]*?<\/span>/, ''); // the keyword line stays out of the share image
  if (!css || i < 0 || j < 0 || !h1) throw new Error('estrutura inesperada em ' + arquivo);
  return { css, heroi: html.slice(i, j), h1: h1Limpo };
}

function paginaDaPrevia(p, partes) {
  return `<!doctype html><html lang="${p.htmlLang}"><head><meta charset="utf-8">
<style>${partes.css}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:${p.fundo || '#a9dfe6'}}
*,*::before,*::after{animation:none!important;transition:none!important}
.hero{position:absolute;inset:0;height:630px!important;min-height:0!important${p.fundo ? ';background:' + p.fundo : ''}}
.hero .cena{top:0!important;overflow:hidden!important;transform-origin:50% 75%!important;transform:${p.cena || 'scale(1.03)'}}.hero .cena .arara{translate:none!important}
.hero .ondas{height:70px}
.hero .adesivo{top:auto!important;bottom:118px;right:42px!important;scale:1.08;transform:rotate(7deg);opacity:1}
.cartao{position:absolute;z-index:5;left:50%;top:22px;transform:translateX(-50%);width:max-content;max-width:1080px;box-sizing:border-box;
  background:var(--creme);border:6px solid var(--tinta);border-radius:28px;box-shadow:9px 9px 0 var(--tinta);padding:14px 34px 16px;text-align:center}
.cartao .chapeu{font-size:17px;padding:10px 18px 9px}
.cartao .chapeu.com-rosto{display:inline-flex;align-items:center;gap:10px;padding-left:8px}
.cartao .chapeu .rosto{width:44px;height:44px;margin:-14px 0 -13px;border-radius:50%;background:var(--creme);border:3px solid var(--tinta)}
.cartao .titulo{font-size:86px;line-height:1.08;margin:8px 0 2px;white-space:nowrap}
.cartao .preco{display:inline-block;margin-top:8px;font:700 27px/1.2 Poppins,sans-serif;color:var(--creme);background:var(--petroleo);
  border:4px solid var(--tinta);border-radius:999px;padding:9px 24px 10px}
.cartao .extra{display:block;margin-top:6px;font:600 20px/1.2 Poppins,sans-serif;color:var(--texto)}
/* o Victor fica inteiro abaixo do quadro do título; as aves, nos cantos de cima */
.hero .victor-heroi{left:44px!important;bottom:22px!important;height:318px!important}
.hero .cena .alfinete{display:none}
.hero .ave{display:none;animation:none!important}
.hero .ave-1{display:block;left:auto!important;right:8px;top:54px!important;width:138px!important}
.hero .ave-3{display:block;left:14px!important;top:64px!important;width:128px!important}
</style></head><body>
${embute(partes.heroi)}
<div class="cartao"><span class="chapeu${p.rosto ? ' com-rosto' : ''}">${p.rosto ? `<img class="rosto" src="${ROSTO}" alt="">` : ''}${attr(p.chapeu)}</span><h1 class="titulo">${partes.h1}</h1>
<span class="preco">${p.preco}</span>${p.extra ? `<span class="extra">${p.extra}</span>` : ''}</div>
</body></html>`;
}

function meta(html, chave, valor, depoisDe) {
  const prop = chave.startsWith('og:') ? 'property' : 'name';
  const re = new RegExp(`<meta ${prop}="${chave.replace(/[:.]/g, '\\$&')}" content="[^"]*">`);
  const tag = `<meta ${prop}="${chave}" content="${attr(valor)}">`;
  if (re.test(html)) return html.replace(re, tag);
  const ancora = new RegExp(`<meta (?:property|name)="${depoisDe.replace(/[:.]/g, '\\$&')}" content="[^"]*">`);
  const m = html.match(ancora);
  if (!m) throw new Error('sem âncora ' + depoisDe);
  return html.replace(m[0], m[0] + '\n' + tag);
}

const IDIOMAS = [
  { lang: 'pt', html: 'pt-BR', og: 'pt_BR', pasta: '' },
  { lang: 'en', html: 'en', og: 'en_US', pasta: 'en/' },
  { lang: 'es', html: 'es', og: 'es_LA', pasta: 'es/' },
];
const endereco = (L, arquivo) => `${SITE}/${L.pasta}${arquivo === 'index.html' ? '' : arquivo}`;

function atualizaHead(html, p, L, arquivo) {
  const url = endereco(L, arquivo);
  const img = `${SITE}/${p.imagem}`;
  const capa = `${SITE}/previas/${L.lang === 'pt' ? '' : L.lang + '/'}inicio.jpg`; // imagem da empresa nos dados para o Google
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${attr(p.titulo)}</title>`);
  html = meta(html, 'description', p.descricao, 'viewport');
  html = html.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);
  // versões em outros idiomas (Google) — refeitas a cada execução
  html = html.replace(/\n?<link rel="alternate" hreflang="[^"]*" href="[^"]*">/g, '');
  const alternos = IDIOMAS.map(o => `<link rel="alternate" hreflang="${o.html}" href="${endereco(o, arquivo)}">`)
    .concat(`<link rel="alternate" hreflang="x-default" href="${endereco(IDIOMAS[0], arquivo)}">`).join('\n');
  html = html.replace(/(<link rel="canonical" href="[^"]*">)/, `$1\n${alternos}`);
  html = meta(html, 'og:type', 'website', 'theme-color');
  html = meta(html, 'og:locale', L.og, 'og:type');
  html = html.replace(/\n?<meta property="og:locale:alternate" content="[^"]*">/g, '');
  html = html.replace(/(<meta property="og:locale" content="[^"]*">)/, '$1' + IDIOMAS.filter(o => o !== L).map(o => `\n<meta property="og:locale:alternate" content="${o.og}">`).join(''));
  html = meta(html, 'og:site_name', 'Cânion do Jatobá', 'og:locale');
  html = meta(html, 'og:title', p.titulo, 'og:site_name');
  html = meta(html, 'og:description', p.descricao, 'og:title');
  html = meta(html, 'og:url', url, 'og:description');
  html = meta(html, 'og:image', img, 'og:url');
  html = meta(html, 'og:image:width', String(p.largura), 'og:image');
  html = meta(html, 'og:image:height', String(p.altura), 'og:image:width');
  html = meta(html, 'og:image:alt', p.alt, 'og:image:height');
  html = meta(html, 'twitter:card', 'summary_large_image', 'og:image:alt');
  // JSON-LD do passeio: mesma descrição e mesma imagem da prévia
  html = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (all, a, json, b) => {
    const d = JSON.parse(json);
    if (d['@type'] === 'TouristTrip') { d.description = p.descricao; d.image = img; if (d.provider) d.provider.image = capa; }
    else if (d['@type'] === 'LocalBusiness') d.image = capa;
    else if (d['@type'] === 'LodgingBusiness') d.image = img;
    return a + JSON.stringify(d) + b;
  });
  return html;
}

(async () => {
  const arqTr = path.join(RAIZ, 'ferramentas', 'traducoes', 'previas.json');
  const TR = fs.existsSync(arqTr) ? JSON.parse(fs.readFileSync(arqTr, 'utf8')) : null;
  const navegador = await chromium.launch();
  const aba = await navegador.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const L of IDIOMAS) {
    if (L.lang !== 'pt' && (!TR || !fs.existsSync(path.join(RAIZ, L.pasta, 'index.html')))) { console.log(`(${L.lang}: sem páginas ou traduções, pulando)`); continue; }
    fs.mkdirSync(path.join(RAIZ, 'previas', L.lang === 'pt' ? '' : L.lang), { recursive: true });
    for (const base of PAGINAS) {
      const p = { ...base, ...(L.lang === 'pt' ? {} : TR.paginas[base.arquivo][L.lang]) };
      const arq = L.pasta + base.arquivo;
      const html = ler(arq);
      const inicio = base.arquivo === 'index.html';
      {
        const slug = inicio ? 'inicio' : base.arquivo.replace('.html', '');
        p.imagem = L.lang === 'pt' ? `previas/${slug}.jpg` : `previas/${L.lang}/${slug}.jpg`;
        p.largura = 1200; p.altura = 630;
        if (!inicio && !p.alt) {
          const nome = p.nome || p.titulo.split(' | ')[0];
          p.alt = { pt: `Ilustração do passeio ${nome}, em Vila Bela-MT: ${p.preco}`, en: `Illustration of the ${nome} tour in Vila Bela, Brazil: ${p.preco}`,
            es: `Ilustración del paseo ${nome} en Vila Bela, Brasil: ${p.preco}` }[L.lang];
        }
        fs.writeFileSync(path.join(RAIZ, arq), atualizaHead(html, p, L, base.arquivo)); // o texto primeiro: não depende do navegador
        const partes = pedacos(html, arq);
        const h1Previa = L.lang === 'pt' ? base.h1 : (TR.paginas[base.arquivo][L.lang] || {}).h1; // título mais curto só na imagem; cada idioma tem o seu
        if (h1Previa) partes.h1 = h1Previa;
        if (base.desenhoDe) { // a página abre com uma foto real, mas a prévia continua com o desenho guardado em ferramentas/, com o selo desta página
          const SELO = /<div class="adesivo[^"]*">[\s\S]*?<\/div>/, selo = (partes.heroi.match(SELO) || [''])[0], desenho = ler(base.desenhoDe);
          if (!selo || !SELO.test(desenho)) throw new Error('sem selo para a prévia de ' + arq);
          partes.heroi = desenho.replace(SELO, () => selo);
        }
        if (base.cenaDe) { // a prévia usa o desenho de outra página (a casa da pousada), com o selo desta
          const outra = pedacos(ler(L.pasta + base.cenaDe), L.pasta + base.cenaDe), SELO = /<div class="adesivo[^"]*">[\s\S]*?<\/div>/;
          partes.heroi = outra.heroi.replace(SELO, (partes.heroi.match(SELO) || [''])[0]);
        }
        const dados = { ...p, rosto: !partes.heroi.includes('victor-heroi'), htmlLang: L.html, chapeu: L.lang === 'pt' ? (base.chapeu || CHAPEU) : ((TR.paginas[base.arquivo][L.lang] || {}).chapeu || TR.chapeu[L.lang]), preco: inicio ? (L.lang === 'pt' ? INICIO_PT : TR.inicio_frase[L.lang]) : p.preco };
        await aba.setContent(paginaDaPrevia(dados, partes), { waitUntil: 'networkidle' });
        await aba.evaluate(() => document.fonts.ready);
        const fontesOk = await aba.evaluate(async () => { await Promise.all([document.fonts.load('86px Anton'), document.fonts.load('700 27px Poppins')]); return ['Anton', 'Poppins'].every(n => [...document.fonts].some(f => f.family.replace(/["']/g, '') === n && f.status === 'loaded')); });
        if (!fontesOk) throw new Error('as fontes Anton/Poppins não carregaram em ' + arq + ' (a prévia sairia com a letra errada)');
        const texto = await aba.$eval('.cartao .titulo', h => {
          const medir = () => { const r = document.createRange(); r.selectNodeContents(h); return r.getBoundingClientRect().width; };
          let px = 86;
          while (medir() > 615 && px > 56) { px -= 2; h.style.fontSize = px + 'px'; }
          return { px, largura: Math.round(medir()) };
        });
        if (texto.largura > 615) throw new Error(`nome largo demais em ${arq}: ${texto.largura}px`);
        // as aves vão nos vãos ao lado do quadro do título; se o vão for estreito, a ave diminui ou some
        await aba.evaluate(() => {
          const c = document.querySelector('.cartao').getBoundingClientRect();
          const cabe = (sel, x0, x1, larg) => {
            const el = document.querySelector(sel); if (!el) return;
            const w = Math.min(larg, x1 - x0 - 20);
            if (w < 92) { el.style.setProperty('display', 'none', 'important'); return; }
            el.style.setProperty('width', w + 'px', 'important'); el.style.setProperty('right', 'auto', 'important');
            el.style.setProperty('left', Math.round(x0 + (x1 - x0 - w) / 2) + 'px', 'important');
          };
          cabe('.hero .ave-3', 0, c.left, 128); cabe('.hero .ave-1', c.right + 9, 1200, 138);
        });
        // o selo encolhe o necessário, preso ao canto de baixo à direita, para não cobrir o desenho principal
        if (base.seloMinX) await aba.$eval('.hero .adesivo', (a, minX) => {
          const antes = a.getBoundingClientRect(); let e = 1.08;
          while (a.getBoundingClientRect().left < minX && e > 0.8) {
            e = Math.round((e - 0.02) * 100) / 100; a.style.scale = String(e); a.style.translate = '0 0';
            const r = a.getBoundingClientRect(); a.style.translate = `${antes.right - r.right}px ${antes.bottom - r.bottom}px`;
          }
        }, base.seloMinX);
        const largura = await aba.$eval('.cartao', e => e.getBoundingClientRect().width);
        if (largura > 1120) throw new Error(`quadro largo demais em ${arq}: ${largura}px`);
        let q = 86, buf;
        do { buf = await aba.screenshot({ type: 'jpeg', quality: q }); q -= 6; } while (buf.length > 280 * 1024 && q > 40);
        fs.writeFileSync(path.join(RAIZ, p.imagem), buf);
        console.log(`${p.imagem}: ${Math.round(buf.length / 1024)} KB, nome em ${texto.px}px (${texto.largura}px de largura)`);
      }
      console.log(`${arq}: título ${p.titulo.length} car., descrição ${p.descricao.length} car., imagem ${p.imagem}`);
    }
  }
  await navegador.close();
})().catch(e => { console.error(e); process.exit(1); });
