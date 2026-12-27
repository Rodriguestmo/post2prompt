<img src="docs/icon.svg" width="96" alt="">

# Post2Prompt

[English](README.md)

Extensão do Chrome que transforma posts, threads e artigos do X (Twitter) em Markdown limpo, salva o arquivo e abre no Claude, no Claude Code ou no Codex com o seu prompt já digitado.

Gratuita e de código aberto, com [licença MIT](LICENSE): use, copie, modifique, venda. Sem conta, sem rastreamento e sem dependências.

![Menu do Post2Prompt aberto em um post de demonstração](docs/screenshot.png)

## Instalação

1. Baixe o [post2prompt.zip](https://github.com/Rodriguestmo/post2prompt/releases/latest/download/post2prompt.zip) e descompacte em um lugar fixo. O Chrome roda a extensão a partir dessa pasta, então não a apague.
2. Abra `chrome://extensions` e ligue o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e escolha a pasta `post2prompt`.
4. Abra um post no X e clique no botão laranja na borda direita. Recarregue as abas do X que já estavam abertas.

Precisa do Chrome 122 ou mais novo.

### Bom saber

- **O Modo do desenvolvedor precisa continuar ligado.** O Post2Prompt não está na Chrome Web Store, e o Chrome só roda extensões de fora da loja nesse modo. Ele pode mostrar um lembrete ao abrir.
- **Ela não se atualiza sozinha.** Quando sair uma versão nova, baixe o zip, troque o conteúdo da pasta e clique em recarregar no card da extensão. Para ser avisado, use **Watch > Custom > Releases** nesta página.
- **O atalho não funciona?** Outra extensão pode estar usando as mesmas teclas. Confira em `chrome://extensions/shortcuts`.
- **"Abrir no" não faz nada?** O aplicativo escolhido precisa estar instalado. Salvar e copiar funcionam sem nenhum aplicativo.

## O que faz

- Salva o post em uma pasta dentro de Downloads ou copia o Markdown.
- Junta a thread inteira do autor em um arquivo só (dá para desligar).
- Converte artigos do X: títulos, listas, links, código, imagens, vídeos e posts incorporados.
- Mantém enquetes, posts citados e notas da comunidade.
- Atalhos: `Alt+Shift+S` salva, `Alt+Shift+A` salva e abre no aplicativo escolhido.

## Privacidade

Quando você usa uma ação, o número daquele post vai para a [API pública do FxTwitter](https://docs.fxtwitter.com), que devolve o conteúdo. Nada mais sai do navegador.

## Limites

- Posts privados ou apagados não podem ser lidos.
- Em páginas `x.com/i/article/...`, abra o post que publicou o artigo.
- Se o FxTwitter estiver fora do ar, a extensão não funciona.
- O prompt nunca é enviado sozinho. Confira antes de apertar Enter: o texto do post foi escrito por outra pessoa.

## Contribuir

Todo mundo é bem-vindo: abra uma issue ou mande um pull request. Os detalhes estão no [README em inglês](README.md#contributing).

Projeto independente, sem vínculo com X, Anthropic, OpenAI ou FxTwitter.
