// Prévias de compartilhamento (WhatsApp, Instagram, Facebook) do site Cânion do Jatobá.
//
// O que faz:
//   1. Desenha uma imagem 1200x630 para cada passeio (previas/<passeio>.jpg), no estilo ilustrado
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

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RAIZ = path.resolve(__dirname, '..');
const SITE = 'https://caniondojatoba.com.br';
const CHAPEU = 'PASSEIO COM GUIA · VILA BELA-MT';

const PAGINAS = [
  { arquivo: 'index.html', imagem: 'capa.jpg', largura: 1200, altura: 675, cena: 'translateY(92px) scale(1.03)',
    titulo: 'Cânion do Jatobá | Passeios com o Victor Guia em Vila Bela-MT',
    descricao: 'Cachoeiras, trilhas e o Rio Guaporé com guia local. Pousada e almoço caseiro. Monte seu roteiro e reserve pelo WhatsApp.',
    alt: 'Ilustração do Cânion do Jatobá: trilhas, cachoeiras e Rio Guaporé com o guia Victor, pousada e almoço caseiro' },
  { arquivo: 'canion-do-jatoba.html', preco: 'R$ 150 por pessoa + R$ 20 de entrada', cena: 'translateY(92px) scale(1.03)',
    titulo: 'Cânion do Jatobá | Trilha leve com guia em Vila Bela-MT',
    descricao: 'Trilha leve de 5 km com banho no cânion, Poço Azul e Poço das Noivas. Vai com criança. R$ 150 + R$ 20 de entrada. Reserve pelo WhatsApp.' },
  { arquivo: 'cachoeira-do-jatoba.html', preco: 'R$ 250 por pessoa + R$ 20 de entrada',
    titulo: 'Cachoeira do Jatobá | Aventura com guia em Vila Bela-MT',
    descricao: 'A trilha mais difícil de Vila Bela: 12 km, subida com corda e banho no alto da cachoeira. Só para adultos. R$ 250 + R$ 20 de entrada.' },
  { arquivo: 'cascata-dos-namorados.html', preco: 'R$ 120 por pessoa · sem taxa de entrada',
    titulo: 'Cascata dos Namorados | Passeio em família em Vila Bela-MT',
    descricao: 'Trilha plana de 3,6 km até a Cascata dos Namorados e a Cascatinha. Vai com criança. R$ 120, sem taxa de entrada. Reserve pelo WhatsApp.' },
  { arquivo: 'rio-guapore.html', preco: 'R$ 250 por pessoa · barco incluso',
    titulo: 'Rio Guaporé | Passeio de barco no pôr do sol em Vila Bela-MT',
    descricao: 'Fim de tarde de barco com pôr do sol e chance de ver boto, araras e macacos. R$ 250, sem taxas. Criança de 5 a 10 anos paga meia.' },
  { arquivo: 'cachoeira-do-capivari.html', preco: 'R$ 150 por pessoa + R$ 20 de entrada', extra: 'Com a Trilha do Cipó: R$ 250', cena: 'translateY(60px) scale(1.03)',
    titulo: 'Cachoeira do Capivari | Para todas as idades, Vila Bela-MT',
    descricao: 'O carro para de frente para a cachoeira: vai criança e idoso. R$ 150 + R$ 20 de entrada. Com a Trilha do Cipó, R$ 250. Reserve pelo WhatsApp.' },
  { arquivo: 'cachoeira-da-poaia.html', preco: 'R$ 200 por pessoa · sem taxa de entrada',
    titulo: 'Cachoeira da Poaia | Trilha com guia em Vila Bela-MT',
    descricao: 'Trilha difícil de 10 km com piscinas naturais e o mirante da Cascata dos Namorados. R$ 200, sem taxa de entrada. Reserve pelo WhatsApp.' },
  { arquivo: 'funil-e-samambaia.html', preco: 'R$ 200 por pessoa + R$ 20 de entrada',
    titulo: 'Funil e Samambaia | Duas cachoeiras com guia em Vila Bela-MT',
    descricao: 'Trilha moderada de 8 km até as Cachoeiras do Funil e da Samambaia. R$ 200 + R$ 20 de entrada. Reserve pelo WhatsApp.' },
  { arquivo: 'teresa-de-benguela.html', preco: 'R$ 230 por pessoa · sem taxa de entrada', cena: 'translateY(45px) scale(1.03)',
    titulo: 'Teresa de Benguela | Trilha com guia em Vila Bela-MT',
    descricao: '4 km de trilha, 2 de subida, até a Cachoeira Teresa de Benguela, a Cachoeira do Encanto e o Poço do Amor. R$ 230, sem taxa de entrada.' },
];

const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ler = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

function pedacos(html, arquivo) {
  const css = ((html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '').replace(/@font-face\{[^}]*\}/g, '');
  const i = html.indexOf('<div class="hero">'), j = html.indexOf('<section class="abre', i);
  const h1 = (html.match(/<h1 class="titulo">([\s\S]*?)<\/h1>/) || [])[1];
  const logo = (html.match(/<a class="marca"[^>]*><img src="(data:image\/png;base64,[^"]+)"/) || [])[1];
  if (!css || i < 0 || j < 0 || !h1 || !logo) throw new Error('estrutura inesperada em ' + arquivo);
  return { css, heroi: html.slice(i, j), h1, logo };
}

function paginaDaPrevia(p, partes) {
  return `<!doctype html><html lang="${p.htmlLang}"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Poppins:wght@500;600;700&display=swap" rel="stylesheet">
<style>${partes.css}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#a9dfe6}
*,*::before,*::after{animation:none!important;transition:none!important}
.hero{position:absolute;inset:0;height:630px!important;min-height:0!important}
.hero .cena{transform:${p.cena || 'scale(1.03)'}}
.hero .ondas{height:70px}
.hero .adesivo{top:auto!important;bottom:118px;right:42px!important;scale:1.08;transform:rotate(7deg);opacity:1}
.cartao{position:absolute;z-index:5;left:50%;top:22px;transform:translateX(-50%);width:max-content;max-width:1080px;box-sizing:border-box;
  background:var(--creme);border:6px solid var(--tinta);border-radius:28px;box-shadow:9px 9px 0 var(--tinta);padding:14px 34px 16px;text-align:center}
.cartao .chapeu{font-size:17px;padding:10px 18px 9px}
.cartao .titulo{font-size:86px;line-height:1.08;margin:8px 0 2px;white-space:nowrap}
.cartao .preco{display:inline-block;margin-top:8px;font:700 27px/1.2 Poppins,sans-serif;color:var(--creme);background:var(--petroleo);
  border:4px solid var(--tinta);border-radius:999px;padding:9px 24px 10px}
.cartao .extra{display:block;margin-top:6px;font:600 20px/1.2 Poppins,sans-serif;color:var(--texto)}
</style></head><body>
${partes.heroi}
<div class="cartao"><span class="chapeu">${p.chapeu}</span><h1 class="titulo">${partes.h1}</h1>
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
    if (d['@type'] === 'TouristTrip') { d.description = p.descricao; d.image = img; }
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
      if (!(inicio && L.lang === 'pt')) {
        const slug = inicio ? 'inicio' : base.arquivo.replace('.html', '');
        p.imagem = L.lang === 'pt' ? `previas/${slug}.jpg` : `previas/${L.lang}/${slug}.jpg`;
        p.largura = 1200; p.altura = 630;
        if (!inicio) {
          const nome = p.titulo.split(' | ')[0];
          p.alt = { pt: `Ilustração do passeio ${nome}, em Vila Bela-MT: ${p.preco}`, en: `Illustration of the ${nome} tour in Vila Bela, Brazil: ${p.preco}`,
            es: `Ilustración del paseo ${nome} en Vila Bela, Brasil: ${p.preco}` }[L.lang];
        }
        const dados = { ...p, htmlLang: L.html, chapeu: L.lang === 'pt' ? CHAPEU : TR.chapeu[L.lang], preco: inicio ? TR.inicio_frase[L.lang] : p.preco };
        await aba.setContent(paginaDaPrevia(dados, pedacos(html, arq)), { waitUntil: 'networkidle' });
        await aba.evaluate(() => document.fonts.ready);
        const texto = await aba.$eval('.cartao .titulo', h => {
          const medir = () => { const r = document.createRange(); r.selectNodeContents(h); return r.getBoundingClientRect().width; };
          let px = 86;
          while (medir() > 615 && px > 56) { px -= 2; h.style.fontSize = px + 'px'; }
          return { px, largura: Math.round(medir()) };
        });
        if (texto.largura > 615) throw new Error(`nome largo demais em ${arq}: ${texto.largura}px`);
        const largura = await aba.$eval('.cartao', e => e.getBoundingClientRect().width);
        if (largura > 1120) throw new Error(`quadro largo demais em ${arq}: ${largura}px`);
        let q = 86, buf;
        do { buf = await aba.screenshot({ type: 'jpeg', quality: q }); q -= 6; } while (buf.length > 280 * 1024 && q > 40);
        fs.writeFileSync(path.join(RAIZ, p.imagem), buf);
        console.log(`${p.imagem}: ${Math.round(buf.length / 1024)} KB, nome em ${texto.px}px (${texto.largura}px de largura)`);
      }
      fs.writeFileSync(path.join(RAIZ, arq), atualizaHead(html, p, L, base.arquivo));
      console.log(`${arq}: título ${p.titulo.length} car., descrição ${p.descricao.length} car., imagem ${p.imagem}`);
    }
  }
  await navegador.close();
})().catch(e => { console.error(e); process.exit(1); });
