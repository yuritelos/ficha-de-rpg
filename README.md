# Ficha de RPG

Ficha de personagem que roda no navegador, com história, status, atributos, magias e rolagem de dados. Não precisa de instalação nem de conta: a ficha é salva em um arquivo `.json` que fica com você.

![Ficha aberta na página de Lore](docs/img/captura.png)

## Como usar

1. Baixe o projeto em **Code > Download ZIP** e extraia, ou clone o repositório.
2. Abra o `docs/index.html` no navegador.
3. Preencha a ficha e clique em **Baixar .json** para salvar.
4. Para continuar depois, clique em **Abrir .json** ou arraste o arquivo para a página.

O navegador também guarda um rascunho automático, mas ele some se você limpar os dados do site. O `.json` é a cópia segura.

As fontes vêm do Google Fonts. Sem internet, a ficha funciona com as fontes do sistema.

## O que tem na ficha

- **Personagem:** nome, idade, level e imagem.
- **Atributos:** Inteligência, Reflexo, Destreza, Força e Presença, de 0 a 4, com 5 pontos para distribuir (o total pode ser mudado). Clique no nome do atributo para rolar o teste.
- **Lore:** história em capítulos, escrita em markdown, e personalidade.
- **Status:** Vida, Postura, Mana, Força, Velocidade e Resistência, com resistências por tipo de dano.
- **Magias:** tipo, descrição, efeitos, dados, custo de mana, limite de usos e restrição.
- **Efeitos:** uma lista pronta e os que você criar.
- **Temas:** Original, Terracota, Tempestade e Abismo azul.

## Regras

### Teste de atributo

O teste rola 1d20, e o valor do atributo define o que cada número significa:

| Resultado | 0 | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- | --- |
| Falha crítica | 1 | 1 | 1 | 1 | 1 |
| Falha | 2 a 8 | 2 a 5 | 2 a 3 | 2 a 3 | – |
| Não acontece nada | 9 a 13 | 6 a 10 | 4 a 8 | 4 a 6 | 2 |
| Acontece o que é para acontecer | 14 a 16 | 11 a 15 | 9 a 12 | 7 a 10 | 3 a 5 |
| Acontece algo a mais | 17 a 19 | 16 a 19 | 13 a 19 | 11 a 19 | 6 a 18 |
| Crítico: seu dano dobra | 20 | 20 | 20 | 20 | 19 |
| Super crítico | – | – | – | – | 20 |

### Dados das magias

Escreva a fórmula no formato `XdY`, como `1d20` ou `2d12 + 1d20`. Há dois tipos de bônus:

- **Complementar:** soma até o valor máximo dos dados, sem passar dele.
- **Fixo:** soma depois e pode passar do máximo.

Exemplo: em `1d20` com 5 de complementar e 3 de fixo, tirar 18 dá 20 com o complementar e 23 no total.

**Conjurar** gasta a mana e um uso da magia. **Só rolar** rola os dados sem gastar nada.

### Novo round

O botão **Novo round** devolve a Postura ao máximo e recarrega as magias com limite por round. Se **Não reseta no próximo round** estiver marcado, a Postura fica como está dessa vez. Magias com limite por combate, dia ou sessão são recarregadas no botão **Recarregar** de cada uma.

## Como modificar

O projeto usa só HTML, CSS e JavaScript, sem dependências nem etapa de build.

| Arquivo | O que faz |
| --- | --- |
| `docs/index.html` | Estrutura da página |
| `docs/css/estilo.css` | Visual e cores dos temas |
| `docs/js/regras.js` | Atributos, testes, status, tipos de magia e efeitos |
| `docs/js/dados.js` | Rolagem de dados e bônus |
| `docs/js/ficha.js` | Formato da ficha, `.json` e rascunho |
| `docs/js/markdown.js` | Markdown dos capítulos |
| `docs/js/temas.js` | Lista e troca de temas |
| `docs/js/app.js` | Interface e botões |

Para adaptar a ficha ao seu sistema, comece por `docs/js/regras.js`.

## Licença

[MIT](LICENSE)
