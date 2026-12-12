# Brisa · Palavras cruzadas diretas

[Jogar no celular](https://ja-818.github.io/palavras/) · Português brasileiro com apoio em espanhol.

Toque em uma pista ou casa e siga a seta. As seis peças incluem todas as letras que faltam na palavra selecionada. Toque em uma peça para jogar na casa laranja. Toque duas vezes em um cruzamento para mudar de direção. Barras escuras marcam o fim de cada resposta. No tabuleiro, use C por Ç e ignore os acentos.

- **Misturar** troca a ordem das peças.
- **Passar** seleciona a próxima palavra sem perder os acertos.
- **Dica** revela a letra selecionada. Cada letra que você acerta por conta própria vale 10 pontos.

## 30 níveis para jogar a sós

| Níveis | Dificuldade | Ajuda |
| --- | --- | --- |
| 1 a 10 | Fácil | Tradução em espanhol e algumas letras |
| 11 a 20 | Médio | Uma frase em português para completar e menos letras |
| 21 a 30 | Difícil | Apenas as pistas da grade |

Cada resposta revela a grafia, o significado em espanhol, um exemplo e botões de áudio. Se um cruzamento completar duas respostas, aparecem dois cartões. Toque numa pista resolvida ou abra o caderno para rever uma palavra. A leitura em voz alta usa a voz pt-BR do aparelho e pode depender de conexão.

Complete uma palavra por dia para manter a sequência. O jogo salva cada tabuleiro e o caderno no navegador. Limpar os dados do site apaga o progresso. Para jogar sem internet, visite o site uma vez com conexão. É possível adicioná-lo à tela inicial no menu do navegador.

## Conteúdo e testes

Os [tabuleiros](site/grids.mjs) têm sete colunas. Cada pista começa com o índice da casa, contando a partir de zero, e uma direção, `>` para a direita ou `v` para baixo. O [vocabulário](site/words.mjs) usa uma linha por palavra no formato `palavra|tradução|exemplo|pista`. A seção archive preserva cartões da versão anterior.

Site estático sem dependências de execução. Para testar, use Node 22 ou superior e rode `node --test`. Para abrir localmente, rode `python3 -m http.server 8000 --bind 127.0.0.1 --directory site`. Desative o cache do service worker durante a edição local.

O GitHub Actions executa os testes a cada push na main, identifica o cache pela revisão do Git e publica somente o diretório site no GitHub Pages.

Fontes locais sob a SIL Open Font License [DM Sans](site/fonts/dm-sans.txt) e [Fraunces](site/fonts/fraunces.txt).
