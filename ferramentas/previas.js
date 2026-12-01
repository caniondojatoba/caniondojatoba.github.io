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
// Rode de novo sempre que mudar preço, título ou descrição de um passeio (edite a tabela PAGINAS abaixo).

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const RAIZ = path.resolve(__dirname, '..');
const SITE = 'https://caniondojatoba.com.br';
const CHAPEU = 'PASSEIO COM GUIA · VILA BELA-MT';

const PAGINAS = [
  { arquivo: 'index.html', imagem: 'capa.jpg', largura: 1200, altura: 675,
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
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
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
.selo-site{position:absolute;z-index:5;left:34px;bottom:30px;display:flex;align-items:center;gap:12px;background:var(--creme);
  border:5px solid var(--tinta);border-radius:999px;box-shadow:6px 6px 0 var(--tinta);padding:7px 22px 7px 8px;font:700 24px/1 Poppins,sans-serif;color:var(--tinta)}
.selo-site img{width:54px;height:54px;border-radius:50%}
</style></head><body>
${partes.heroi}
<div class="cartao"><span class="chapeu">${CHAPEU}</span><h1 class="titulo">${partes.h1}</h1>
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

function atualizaHead(html, p) {
  const url = p.arquivo === 'index.html' ? SITE + '/' : `${SITE}/${p.arquivo}`;
  const img = `${SITE}/${p.imagem}`;
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${attr(p.titulo)}</title>`);
  html = meta(html, 'description', p.descricao, 'viewport');
  html = meta(html, 'og:type', 'website', 'theme-color');
  html = meta(html, 'og:locale', 'pt_BR', 'og:type');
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
  fs.mkdirSync(path.join(RAIZ, 'previas'), { recursive: true });
  const navegador = await chromium.launch();
  const aba = await navegador.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const p of PAGINAS) {
    let html = ler(p.arquivo);
    if (p.arquivo !== 'index.html') {
      const slug = p.arquivo.replace('.html', '');
      p.imagem = `previas/${slug}.jpg`; p.largura = 1200; p.altura = 630;
      const nome = p.titulo.split(' | ')[0];
      p.alt = `Ilustração do passeio ${nome}, em Vila Bela-MT: ${p.preco}`;
      await aba.setContent(paginaDaPrevia(p, pedacos(html, p.arquivo)), { waitUntil: 'networkidle' });
      await aba.evaluate(() => document.fonts.ready);
      const texto = await aba.$eval('.cartao .titulo', h => {
        const medir = () => { const r = document.createRange(); r.selectNodeContents(h); return r.getBoundingClientRect().width; };
        let px = 86;
        while (medir() > 615 && px > 56) { px -= 2; h.style.fontSize = px + 'px'; }
        return { px, largura: Math.round(medir()) };
      });
      if (texto.largura > 615) throw new Error(`nome largo demais em ${p.arquivo}: ${texto.largura}px`);
      const largura = await aba.$eval('.cartao', e => e.getBoundingClientRect().width);
      if (largura > 1120) throw new Error(`quadro largo demais em ${p.arquivo}: ${largura}px`);
      let q = 86, buf;
      do { buf = await aba.screenshot({ type: 'jpeg', quality: q }); q -= 6; } while (buf.length > 280 * 1024 && q > 40);
      fs.writeFileSync(path.join(RAIZ, p.imagem), buf);
      console.log(`${p.imagem}: ${Math.round(buf.length / 1024)} KB, nome em ${texto.px}px (${texto.largura}px de largura)`);
    }
    fs.writeFileSync(path.join(RAIZ, p.arquivo), atualizaHead(html, p));
    console.log(`${p.arquivo}: título ${p.titulo.length} car., descrição ${p.descricao.length} car., imagem ${p.imagem}`);
  }
  await navegador.close();
})().catch(e => { console.error(e); process.exit(1); });
