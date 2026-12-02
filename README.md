# caniondojatoba.github.io
Site oficial do Cânion do Jatobá: passeios com o guia Victor em Vila Bela da Santíssima Trindade (MT). Em português, inglês e espanhol.

## Como o site está organizado

- Os arquivos `.html` na raiz são o site publicado (GitHub Pages, domínio em `CNAME`).
- `previas/`: imagens de prévia (1200x630) que aparecem quando o link de cada passeio é compartilhado no WhatsApp, Instagram ou Facebook. A página inicial usa `capa.jpg`.
- `ferramentas/previas.js`: gera as imagens de `previas/` e atualiza título, descrição e tags de compartilhamento (Open Graph) das 27 páginas (9 em cada idioma). Para mudar um preço, título ou descrição de prévia, edite a tabela `PAGINAS` no começo do arquivo e rode, na raiz do repositório (precisa de Node e Playwright com Chromium):

```
node ferramentas/previas.js
```

## Idiomas (português, inglês e espanhol)

- As bandeirinhas no topo de cada página levam para a mesma página no outro idioma.
- O português (arquivos na raiz) é a fonte. As pastas `en/` e `es/` são geradas a partir dele: não edite essas páginas à mão.
- As traduções ficam em `ferramentas/traducoes/en.json` e `es.json` (a chave é o texto em português). `textos.json` é a lista de textos tirados das páginas e `previas.json` tem os títulos, descrições e textos das prévias em inglês e espanhol.
- Depois de mudar qualquer página em português, rode na raiz do repositório:

```
python3 ferramentas/i18n.py extrair
python3 ferramentas/i18n.py montar
node ferramentas/previas.js
```

O `extrair` atualiza a lista de textos; o `montar` para com erro se faltar a tradução de algum texto novo (acrescente nos dois arquivos `.json`) e depois gera `en/`, `es/` e o `sitemap.xml`; o `previas.js` ajusta títulos, descrições e prévias dos três idiomas.

Atenção: este repositório é a versão oficial do site. Se o site for gerado de novo a partir de um script antigo (como um `gerar.py` usado antes da publicação), as correções feitas depois da publicação se perdem. Aplique qualquer mudança nova sobre os arquivos daqui.
