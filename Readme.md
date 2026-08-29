# Fossil Guesser 🦴

Jogo web de adivinhação de descobertas fósseis desenvolvido com Flask, JavaScript, HTML e CSS. O jogador recebe pistas progressivas sobre uma descoberta e precisa identificar a espécie antes de esgotar as tentativas disponíveis.

## Execução local

```bash
pip install -r requirements.txt
python app.py
```

A aplicação estará disponível em:

http://127.0.0.1:5000

## Estrutura

* `app.py` — aplicação Flask, rota principal e API `/api/descobertas`
* `templates/index.html` — interface principal
* `static/style.css` — estilos da aplicação
* `static/game.js` — lógica do jogo, controle de rodadas, sorteio e validação
* `data/descobertas.json` — dataset das descobertas fósseis

## Sistema de dificuldade

Cada descoberta possui um nível de dificuldade:

* `facil`
* `medio`
* `medio_dificil`
* `dificil`
* `muito_dificil`

A dificuldade é controlada pelo sistema de progressão de rodadas e não é exibida diretamente ao jogador.

| Rodadas | Níveis disponíveis                      |
| ------- | --------------------------------------- |
| 1–2     | Fácil                                   |
| 3–4     | Fácil + Médio                           |
| 5–7     | Fácil + Médio + Médio-difícil           |
| 8–11    | Fácil + Médio + Médio-difícil + Difícil |
| 12+     | Todos                                   |

O sorteio ocorre em duas etapas: primeiro é selecionado o nível de dificuldade e posteriormente uma descoberta dentro desse nível. Os níveis recém-desbloqueados recebem maior peso durante as primeiras rodadas após sua liberação, criando uma progressão gradual.

O sistema também mantém controle das descobertas já utilizadas na sessão para reduzir repetições dentro do mesmo nível.

## Validação e tratamento de eventos

* Atalho `Enter` para confirmação da resposta.
* `event.preventDefault()` utilizado para impedir propagação do evento de teclado para outros elementos da interface.
* Bloqueio de confirmações após o encerramento da rodada.
* Input desabilitado após a finalização da tentativa.
* Tratamento de falhas da API com mensagem de erro para o usuário.
* Número máximo de tentativas centralizado na constante `MAX_TENTATIVAS`.

## Dados

As descobertas são armazenadas em `data/descobertas.json`. Para adicionar uma nova descoberta, basta seguir o schema existente e informar o campo `dificuldade`. A lógica de sorteio não precisa ser modificada.

## Roadmap

* Implementação de modos de jogo por categoria, como `dinossauros` e `geral`.
* Adição do campo `categoria` ao dataset.
* Mapa interativo com localização das descobertas fósseis.
* Inclusão de coordenadas geográficas (`latitude` e `longitude`) no dataset.
* Animação da localização da descoberta no mapa.
