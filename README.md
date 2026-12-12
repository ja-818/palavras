# Brisa

[Jogar](https://ja-818.github.io/palavras/) · Português brasileiro para quem fala espanhol.

Descubra uma palavra de cinco letras em até seis tentativas. O jogo aceita qualquer sequência de cinco letras para testar hipóteses. A lista de respostas contém 150 palavras, cada uma com significado em espanhol e exemplo em português.

- **Fácil** mostra a tradução e oferece até três letras.
- **Médio** começa com uma frase para completar. A tradução e duas letras ficam disponíveis como dicas.
- **Difícil** começa sem pistas. Você pode pedir uma frase e uma letra.

O caderno guarda as palavras estudadas, inclusive depois de seis erros. Uma rodada completa por dia mantém a sequência. O progresso fica no armazenamento local do navegador. Limpar os dados do site apaga o caderno.

A primeira visita carrega os recursos para jogar sem internet. Use a opção de adicionar à tela inicial no menu do navegador. A leitura em voz alta usa a voz pt-BR do aparelho via Web Speech API e pode depender de conexão.

## Desenvolvimento

Site estático, sem dependências de execução. Para testar, use Node 22 ou superior e rode `node --test`. Para abrir localmente, rode `python3 -m http.server 8000 --bind 127.0.0.1 --directory site`. Desative o cache do service worker durante a edição local.

As [listas](site/words.mjs) estão em ordem de dificuldade. Cada linha segue o formato `palavra|significado|frase`. A frase deve conter a palavra uma única vez. O primeiro item abre o nível. Os demais aparecem em ordem aleatória, sem repetição até terminar a lista.

O GitHub Actions executa os testes a cada push na main, identifica o cache pela revisão do Git e publica somente o diretório site no GitHub Pages.

Fontes locais sob a SIL Open Font License [DM Sans](site/fonts/dm-sans.txt) e [Fraunces](site/fonts/fraunces.txt).
