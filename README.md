# Neon District — Campanha de dez fases

Beat ’em up 2D original para navegador, em Phaser 3, TypeScript e Vite. A campanha tem dez fases com trinta arenas, quatro perfis de inimigos (incluindo o chefão), combo, especial, itens, sons e progresso local. Sem backend, autenticação ou assets de jogos existentes.

## Executar localmente

Requer Node.js 22.12+ e npm; validado com Node 26.

```sh
npm install
npm run dev
```

Abra a URL informada pelo Vite, normalmente **http://localhost:5173**. Se a porta estiver ocupada, o Vite informa outra porta livre.

```sh
npm test            # 41 testes de lógica em 7 arquivos
npm run typecheck   # TypeScript estrito, sem emitir arquivos
npm run build       # typecheck + build de produção em dist/
npm run preview     # servir o build de produção
```

Para reproduzir a verificação de navegador:

```sh
npx playwright install chromium
npm run test:browser
```

O teste sobe um Vite isolado em `127.0.0.1:4175`, usa um contexto limpo do Chromium, grava capturas em `test-results/` e encerra navegador/servidor ao finalizar. A porta 4175 precisa estar livre. `TEST_URL` permite usar um servidor Vite já iniciado; `PLAYWRIGHT_CHROMIUM_EXECUTABLE` permite usar um executável Chromium instalado. O teste acessa a cena de desenvolvimento para acelerar frames e reposicionar o jogador; ele não roda contra `dist/` nem substitui uma partida humana para avaliar dificuldade.

## Controles e combate

| Entrada | Ação |
| --- | --- |
| WASD ou setas | Andar na horizontal e na profundidade |
| J ou espaço | Combo frontal de três golpes; segurar encadeia automaticamente |
| K | Especial circular, custo de 35 de energia |
| ← / → na seleção de fases | Escolher uma fase desbloqueada |
| ↑ / ↓ nos menus | Navegar entre as opções |
| Enter / espaço nos menus | Confirmar a opção; iniciar a fase selecionada |
| R nas telas de pausa e resultado | Repetir a fase atual |
| Esc nas telas de resultado | Voltar à seleção de fases |
| Esc ou Ⅱ | Pausar/continuar |
| ↻ | Reiniciar a fase atual |
| ♪ | Ativar/silenciar sons; preferência salva |

Em telas pequenas há controles de toque básicos. A experiência principal continua sendo desktop.

Aproxime-se na mesma faixa vertical e olhe para o alvo. Cada golpe tem preparação e recuperação próprias e acerta cada alvo uma vez. O combo reinicia após uma pausa maior que 1 segundo entre golpes aceitos ou ao sofrer dano. Os três golpes causam **22 / 26 / 36** de dano, com cooldowns de **350 / 370 / 520 ms**. O terceiro tem maior alcance, recuo e impacto visual.

O especial atinge alvos em ambos os lados, até 150 px na horizontal e 65 px na profundidade, causando **48** de dano. Consome **35** de energia, tem cooldown de **1,8 s** e dá invulnerabilidade por 480 ms. Começa-se cada fase com 65 de energia; golpes básicos que acertam recuperam 5 por alvo, e derrotas por golpe básico recuperam mais 8. Especial não recupera sua própria energia. Não há regeneração passiva: use-o para escapar de cercos.

O jogador tem **120 de vida**, com **750 ms** de invulnerabilidade após receber dano. A pausa congela o relógio de gameplay, cooldowns, invulnerabilidade, IA, hit stop e tweens. Trocar de janela também pausa automaticamente.

## Campanha

| Fase | Ambientação | Encontros |
| --- | --- | --- |
| 01 · A última rua | Distrito 07, chuva e letreiros verdes | As três arenas da versão original, com 11 inimigos |
| 02 · Maré de aço | Docas, contêineres e luz azul | Três arenas com 11 inimigos, introduzindo corredores |
| 03 · Coração de ferro | Fundição e tubulações | Primeiro confronto com O Regente; conclusão libera a fase 4 |
| 04 · Mercado das sombras | Barracas, toldos e lanternas | 12 inimigos em três arenas |
| 05 · Último trem | Metrô e composição estacionada | 13 inimigos em três arenas |
| 06 · Alta tensão | Transformadores e subestação | 14 inimigos em três arenas |
| 07 · Acima do distrito | Coberturas, antenas e ventilação | 14 inimigos em três arenas |
| 08 · Águas escuras | Canal, grades e comportas | 14 inimigos em três arenas |
| 09 · Linha de ruptura | Pátio ferroviário e vagões | 15 inimigos em três arenas |
| 10 · O amanhecer do distrito | Fortaleza e portões dourados | Duas arenas com 10 inimigos e confronto final com O Regente |

Derrote a onda inteira para abrir o gate e avance à direita. Limpar uma arena intermediária recupera 14 de vida. Concluir uma fase concede bônus de 500 mais 5 por ponto de vida restante e abre uma tela com a próxima fase. Cada fase começa com vida e energia restauradas e pontuação zerada. A seleção do menu permite repetir qualquer fase desbloqueada. Exibe três cartões por página; as setas do teclado atravessam as páginas, e os botões ←/→ também permitem navegar. A campanha termina somente após a fase 10.

### Inimigos e chefão

| Perfil | Visual / vida | Comportamento |
| --- | --- | --- |
| Brigão | Laranja / 44 | Persegue, golpe de 10 com preparação de 420 ms |
| Brutamontes | Lilás, corpo largo / 88 | Mais lento, golpe de 18 com preparação de 650 ms |
| Corredor | Azul, máscara / 36 | Mais rápido, aproximação em faixas e pequena investida; golpe de 8 |
| O Regente | Dourado, coroa, porte maior / 360 | Alterna varredura frontal ampla e investida, sinalizadas no chão |

A IA mantém a direção do ataque fixa durante sua preparação, permitindo esquiva. Inimigos comuns têm limite de dois atacantes simultâneos e separação suave para melhorar a leitura. O Regente resiste à interrupção por golpes leves; o finalizador e o especial interrompem seu ataque. Ao atingir metade da vida ele entra em fúria: movimento e investida mais rápidos, cooldown e preparação menores. Sua barra e estado aparecem no HUD.

### Itens

- **Cura, caixa branca com cruz verde:** recupera até 28 de vida, respeitando o máximo. Cai a cada terceira derrota, exceto na conclusão da fase.
- **Créditos, caixa dourada:** concede 250 pontos. Uma caixa aparece em cada arena.

Colete passando sobre o item na mesma faixa vertical. Planeje a coleta antes de avançar: os gates anteriores não permitem voltar. Itens restantes são limpos ao avançar para outra arena, reiniciar ou trocar de fase.

## Salvamento local

`ProgressSystem` salva em **`neon-district.progress.v2`**:

- maior fase desbloqueada;
- recorde de cada fase concluída;
- recorde global, definido como a maior pontuação de uma fase/tentativa, incluindo derrota;
- preferência de som.

Saves da campanha de três fases preservam recordes e som e recebem sete posições adicionais para recordes. Quem concluiu a antiga fase 3 começa com a fase 4 desbloqueada; quem apenas a desbloqueou mantém a fase 3. A chave e a versão do formato são preservadas.

O recorde antigo em `neon-district.best` é lido e preservado na migração. O salvamento trata JSON inválido, valores fora do limite, indisponibilidade e falhas de escrita sem impedir o jogo. A versão é explícita para futuras migrações.

O progresso é um **checkpoint entre fases**, sem retomada no meio de uma arena. Reabrir o jogo seleciona a maior fase desbloqueada; uma tentativa interrompida recomeça do início da fase. Se o armazenamento estiver bloqueado, os dados funcionam apenas em memória.

## Arquitetura preservada e extensões

O bootstrap, `StreetScene`, entidades `Fighter`/`Player`/`Enemy`, `WaveSystem`, `CombatSystem`, input e HUD foram preservados e evoluídos. As funções de combate e `WAVES` da Fase 1 continuam exportadas. A primeira fase mantém sua configuração original.

```text
src/
  main.ts                       # bootstrap Phaser
  style.css                     # menus, campanha, HUD e responsividade
  game/
    config/gameplay.ts          # vida, energia e perfis inimigos
    config/level.ts             # campanha, temas e ondas; WAVES original
    types/index.ts              # contratos comuns
    scenes/StreetScene.ts       # integração, ciclo da fase e resolução de golpes
    scenes/WorldRenderer.ts     # cenário extraído da cena, temas das dez fases
    entities/Fighter.ts         # estado comum e apresentação visual
    rendering/FighterRenderer.ts # cartum articulado, roupas, sombras e poses
    entities/Player.ts          # energia e timestamp do especial
    entities/Enemy.ts           # perfil, telegraph, padrão e fúria
    systems/CombatSystem.ts     # regras puras de dano, tempo e alcance
    systems/ComboSystem.ts      # sequência, janela e regras do especial
    systems/WaveSystem.ts       # ondas e gates, independente de renderização
    systems/EnemyAISystem.ts    # aproximação, separação e decisão de ataque
    systems/ItemSystem.ts       # spawn, desenho e coleta de itens
    systems/ProgressSystem.ts   # schema validado, migração e persistência segura
    systems/AudioSystem.ts      # efeitos Web Audio originais e mute
    systems/InputSystem.ts     # teclado e toque
    ui/HUD.ts                   # menus, seleção, vida, energia, combo e boss
    utils/collision.ts          # colisão lógica
    utils/pickup.ts             # regras puras de recompensa
  tests/                        # 41 testes relevantes
scripts/browser-smoke.mjs       # integração e capturas em Chromium
```

A cena continua como ponto de integração; cenário e decisões de IA foram extraídos para conter seu crescimento. O eixo Y representa os pés dos personagens e determina a ordem de desenho. Hit stop curto, números de dano, faíscas, arcos do finalizador, flash do especial e tremor de câmera reforçam o impacto. Recursos transitórios e inimigos antigos são limpos ao trocar de onda/fase. Não foi adicionado motor de física ou framework de estado.

Os efeitos sonoros são sintetizados por Web Audio, sem arquivos externos, e só iniciam após interação do usuário. Há fallback silencioso se o navegador não fornecer áudio. Não há trilha musical nesta versão.

## Validação e limites

- **41 testes unitários passando:** os 14 originais mais 27 para combo, especial, progresso, migração, falhas de storage, IA, campanha e itens.
- **Typecheck e build aprovados.** O Vite emite um aviso pelo bundle do Phaser: aproximadamente 1,25 MB / 347 kB gzip.
- **Teste de navegador aprovado:** custo do especial, coleta, pausa, bloqueio de fases, trinta arenas, combos, chefão/fúria, vitória, derrota, reinício, seleção e persistência após reload, incluindo mute. Sem exceções de JavaScript observadas. Web Audio chegou ao estado `running`; a qualidade audível não foi avaliada automaticamente.
- A campanha foi validada com frames acelerados e reposicionamento assistido, mantendo timing, dano e progressão normais. O balanceamento ainda merece partidas humanas completas.
- No PC, o quadro acompanha a proporção 1120×600 do canvas e a altura disponível, sem faixas laterais internas, cortes ou distorção. Verificações em 1920×1080, 1366×768, 1280×720 e 1024×600 conferem encaixe do canvas e do menu; há também captura em 390 px sem overflow horizontal. Toque não foi validado em aparelho físico.
- Personagens originais em cartum desenhado em código, com contorno suavizado, roupas, sombras e membros articulados. Repouso, caminhada, combo, especial, dano e queda usam o relógio de gameplay; os ataques acompanham preparação e recuperação do combate. Os cenários preservam a base urbana com pequenos ajustes de paleta.
- O teste de navegador gera `test-results/stage-01.png` até `stage-10.png` para revisar as ambientações e também gera `test-results/characters-0.png` e `characters-1.png`, com os cinco personagens em poses e direções diferentes para revisão visual.
- Sem pulo, gamepad, trilha, multiplayer ou backend. IA simples, sem navegação por obstáculos; separação suave não impede toda sobreposição.
- As fontes Google são opcionais e possuem alternativas locais.
