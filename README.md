# caniondojatoba.github.io
Site oficial do Victor Guia - Cânion do Jatobá, Vila Bela da Santíssima Trindade (MT)

## Como o site está organizado

- Os arquivos `.html` na raiz são o site publicado (GitHub Pages, domínio em `CNAME`).
- `previas/`: imagens de prévia (1200x630) que aparecem quando o link de cada passeio é compartilhado no WhatsApp, Instagram ou Facebook. A página inicial usa `capa.jpg`.
- `ferramentas/previas.js`: gera as imagens de `previas/` e atualiza título, descrição e tags de compartilhamento (Open Graph) das 9 páginas. Para mudar um preço, título ou descrição de prévia, edite a tabela `PAGINAS` no começo do arquivo e rode, na raiz do repositório (precisa de Node e Playwright com Chromium):

```
node ferramentas/previas.js
```

Atenção: este repositório é a versão oficial do site. Se o site for gerado de novo a partir de um script antigo (como um `gerar.py` usado antes da publicação), as correções feitas depois da publicação se perdem. Aplique qualquer mudança nova sobre os arquivos daqui.
