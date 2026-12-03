# caniondojatoba.github.io
Site oficial do Cânion do Jatobá: passeios com o guia Victor em Vila Bela da Santíssima Trindade (MT). Em português, inglês e espanhol.

## Como o site está organizado

- Os arquivos `.html` na raiz são o site publicado (GitHub Pages, domínio em `CNAME`): a página inicial, os 8 passeios, `como-chegar.html` (a página para mandar no WhatsApp no lugar do link do Google Maps) e `pousada.html`.
- `ilustracoes/`: os desenhos que várias páginas usam, em SVG: o Victor (`victor-corpo.svg` e `victor-rosto.svg`) e as aves da região. As páginas apontam para eles com `/ilustracoes/nome.svg`.
- `previas/`: imagens de prévia (1200x630) que aparecem quando o link de cada passeio é compartilhado no WhatsApp, Instagram ou Facebook. A da página inicial é `previas/inicio.jpg`; a `capa.jpg` é a capa antiga, que continua no ar para os links já compartilhados.
- `ferramentas/previas.js`: gera as imagens de `previas/` e atualiza título, descrição e tags de compartilhamento (Open Graph) das 33 páginas (11 em cada idioma). Para mudar um preço, título ou descrição de prévia, edite a tabela `PAGINAS` no começo do arquivo e rode, na raiz do repositório (precisa de Node e Playwright com Chromium):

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

Outros arquivos: `404.html` é uma página só, com as três línguas (o `montar` não gera cópias dela); `fontes/` tem as letras do site (Anton e Poppins); `favicon.ico`, `favicon-96.png` e `apple-touch-icon.png` são os ícones.

Página nova: além de criar o `.html` na raiz, acrescente o nome dela na lista `PAGINAS` do `ferramentas/i18n.py`, na tabela `PAGINAS` do `ferramentas/previas.js` e em `ferramentas/traducoes/previas.json` (título, descrição e textos da prévia em inglês e espanhol).

Detalhes que as ferramentas cuidam sozinhas (bom saber antes de procurar um texto no HTML):

- **Espaço que não quebra.** O `montar` troca, no texto visível das páginas em português e das traduções, o espaço de `R$ 150`, `5 km`, `500 m` e `km 17` por `&nbsp;`, para o valor não se separar do `R$` no fim da linha. No arquivo fica `R$&nbsp;150`. As chaves dos dicionários continuam com espaço comum.
- **Telefone.** Em português aparece `(65) 99811-5314`; em inglês e espanhol o `montar` escreve `+55 65 99811-5314`, com o código do país.
- **Prévias.** O `previas.js` usa as fontes da pasta `fontes/` (não depende de internet) e põe o rosto do Victor na etiqueta das prévias dos passeios. Na tabela `PAGINAS`, `cenaDe` faz uma prévia usar o desenho de outra página (a da pousada usa a casa do `como-chegar.html`) e `seloMinX` encolhe o selo para ele não cobrir o desenho principal.
- **Verificação do Google.** A linha `<meta name="google-site-verification" ...>` no `<head>` do `index.html` é a prova de que o site é nosso no Google Search Console. Não remover nem alterar: sem ela o Google perde a verificação. Ela também está guardada em `ferramentas/i18n.py` (`GOOGLE`), e o `montar` recoloca se ela sumir.
- **Menu lateral.** Abaixo de 1040 px de largura o topo tem, à esquerda, o botão de três risquinhos, que abre o menu (a "gaveta") pela esquerda, com as seções do site (nas páginas internas o primeiro item é "Início") e, no fim, os botões do Instagram e do Facebook. Ele se recolhe sozinho depois de 5 segundos sem toque (a barrinha amarela mostra o tempo); aberto pelo teclado ou por leitor de tela, não fecha sozinho. O HTML da gaveta e o script ficam em cada página, logo depois do topo e antes do `</body>`.
- **Topo.** É uma faixa clara com uma linha escura embaixo, igual do começo ao fim da página. No celular: botão do menu à esquerda; à direita, Instagram e Facebook e as bandeiras. A logo redonda saiu do topo (continua no rodapé e nos ícones). O WhatsApp também saiu do topo e do menu, em todas as telas: quem leva ao WhatsApp é o botão verde flutuante, além dos botões dentro das páginas. A partir de 620 px aparece também o nome "CÂNION DO JATOBÁ", que leva à página inicial; abaixo de 340 px as redes sociais ficam só dentro do menu.
- **Desenho do alto da página.** A faixa do topo cobre os primeiros 79 px do desenho. O fim do CSS de cada página (as regras que vêm logo depois de `.gaveta-social svg`) desce o adesivo, o Victor, os pássaros, a placa e o alfinete para nada ficar atrás da faixa. Ao mexer na altura do topo, ajustar esses números junto.
- **Telas baixas.** Em celulares com menos de 620 px de altura útil (iPhone SE, por exemplo) a faixa do desenho no topo fica mais baixa; o CSS diminui o selo e, na página inicial, troca o Victor de corpo inteiro por uma etiqueta com o rosto dele, para nada ficar cortado.

Atenção: este repositório é a versão oficial do site. Se o site for gerado de novo a partir de um script antigo (como um `gerar.py` usado antes da publicação), as correções feitas depois da publicação se perdem. Aplique qualquer mudança nova sobre os arquivos daqui.
