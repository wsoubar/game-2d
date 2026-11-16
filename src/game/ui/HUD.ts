import { LEVELS, stageNumber } from '../config/level';
export type Screen = 'start' | 'pause' | 'cleared' | 'won' | 'lost';
const $ = (id: string) => document.getElementById(id)!;
export function mountUI() {
  document.querySelector('#app')!.innerHTML = `
  <main class="shell">
    <header class="topbar"><div class="brand"><span class="brand-icon">ϟ</span> AFTERHOURS<span style="color:#727783;font-weight:400">/</span> ARCADE</div><nav class="nav"><span>Feito para jogar.</span><b class="tag">VOL. 002</b></nav></header>
    <section class="intro"><div><div class="eyebrow"><i class="dot"></i> UM ARCADE ORIGINAL · BEAT ’EM UP</div><h1>NEON <span>DISTRICT</span></h1><p class="subtitle">Dez territórios. Uma cidade. O distrito está em suas mãos.</p></div><div class="intro-right"><div><div class="meta-label">MODO DE JOGO</div><div class="meta-value">01 jogador</div></div><div><div class="meta-label">LOCALIZAÇÃO</div><div class="meta-value" id="location-label">Distrito 07 · Meia-noite</div></div></div></section>
    <section class="game-frame" aria-label="Neon District — jogo"><div class="hud"><div class="fighter-hud"><div class="avatar">ϟ</div><div class="fighter-details"><div class="hp-head"><span class="hud-label">KAI <span style="color:#7d876b">/ P1</span></span><span class="hp-number" id="hp-number">120 / 120</span></div><div class="health-track" role="progressbar" aria-label="Vida" aria-valuemin="0" aria-valuemax="120" aria-valuenow="120" id="hp-track"><div class="health-fill" id="hp-fill"></div></div><div class="energy-head"><span>ENERGIA · K</span><span id="energy-number">65 / 100</span></div><div class="energy-track"><div id="energy-fill"></div></div></div></div><div class="wave-hud"><div><div class="hud-sub">PONTUAÇÃO</div><div class="hud-val" id="score">000000</div></div><div><div class="hud-sub">ONDA</div><div class="hud-val" id="wave">01 / 03</div></div><div><div class="hud-sub">INIMIGOS</div><div class="hud-val" id="enemies">—</div></div></div><div class="hud-buttons"><button class="icon-button" id="sound" aria-label="Ativar sons" aria-pressed="false">♪</button><button class="icon-button" id="pause" aria-label="Pausar jogo" disabled>Ⅱ</button><button class="icon-button" id="restart" aria-label="Reiniciar fase" disabled>↻</button></div></div>
    <div class="viewport"><div id="game-canvas" aria-label="Use WASD ou setas para andar e J ou espaço para atacar"></div><div class="combat-feedback" id="combo-feedback"></div><div class="boss-hud" id="boss-hud" hidden><div><span>O REGENTE</span><span id="boss-phase">GUARDIÃO DA FUNDIÇÃO</span></div><div class="boss-track"><div id="boss-fill"></div></div></div><div class="toast" id="toast" role="status" aria-live="polite"></div><div class="overlay" id="overlay"><div class="menu-inner"><div class="menu-kicker" id="menu-kicker">DISTRITO 07 · A NOITE É SUA</div><div class="game-title" id="menu-title">NEON<span>DISTRICT</span></div><p class="menu-description" id="menu-description">As ruas têm novas regras.<br>Abra caminho. Enfrente a noite. Recupere o distrito.</p><div class="stage-select" id="stage-select"></div><div class="stage-navigation" id="stage-navigation"><button id="stage-prev" aria-label="Fases anteriores">←</button><span id="stage-page" aria-live="polite"></span><button id="stage-next" aria-label="Próximas fases">→</button></div><button class="primary" id="play">INICIAR JOGO &nbsp; →</button><button class="secondary" id="menu-restart" hidden>REINICIAR</button><button class="secondary" id="menu-home" hidden>SELECIONAR FASE</button><div class="menu-note" id="menu-note">10 FASES &nbsp; / &nbsp; COMBO ×3 &nbsp; / &nbsp; PROGRESSO LOCAL</div></div></div></div>
    <div class="game-bottom"><span class="live"><i class="dot"></i><span id="status">PRONTO PARA JOGAR</span></span><span id="level-label">FASE 01 &nbsp; / &nbsp; A ÚLTIMA RUA</span><span>PHASER 3 · 2D ARCADE</span></div></section>
    <div class="touch-controls" aria-label="Controles de toque"><div class="touch-dpad"><button data-key="left" aria-label="Esquerda">←</button><button data-key="up" aria-label="Cima">↑</button><button data-key="down" aria-label="Baixo">↓</button><button data-key="right" aria-label="Direita">→</button></div><button data-key="attack">GOLPE</button><button data-key="special">ϟ</button></div>
    <section class="below-game"><div><div class="section-label">DOMINE AS RUAS</div><div class="control-row"><div class="control"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span> Mover <span style="color:#626977">/</span> <span>↑ ↓ ← →</span></div><div class="control"><kbd>J</kbd><span>ou</span><kbd>ESPAÇO</kbd> Atacar</div><div class="control"><kbd>K</kbd> Especial · 35 energia</div><div class="control"><kbd>ESC</kbd> Pausar</div></div></div><div class="mission"><div class="section-label">SUA MISSÃO</div><p>Conquiste os dez territórios. <strong>Avance para a direita.</strong><br>Encadeie três golpes. Colete cura e créditos. Enfrente O Regente.</p></div></section>
    <footer class="footer"><span>© 2026 AFTERHOURS ARCADE &nbsp;·&nbsp; ARTE E UNIVERSO ORIGINAIS</span><span>SEM FICHAS. SÓ REFLEXOS. ↗</span></footer>
  </main>`;
}

export interface HUDExtras { energy?: number; combo?: number; level?: number; bossHp?: number; bossMaxHp?: number; enraged?: boolean }
export function updateHUD(hp: number, score: number, wave: number, remaining: number, extras: HUDExtras = {}) {
  $('hp-number').textContent = `${hp} / 120`;
  $('hp-fill').style.width = `${hp / 120 * 100}%`;
  $('hp-track').setAttribute('aria-valuenow', String(hp));
  $('score').textContent = String(score).padStart(6, '0');
  $('wave').textContent = `0${wave + 1} / 03`;
  $('enemies').textContent = String(remaining).padStart(2, '0');
  const energy = extras.energy ?? 65;
  $('energy-number').textContent = `${energy} / 100`;
  $('energy-fill').style.width = `${energy}%`;
  $('energy-fill').classList.toggle('ready', energy >= 35);
  $('combo-feedback').textContent = extras.combo ? `${extras.combo} / 3 · ${extras.combo === 3 ? 'FINALIZADOR' : 'COMBO'}` : '';
  const level = LEVELS[extras.level ?? 0];
  $('location-label').textContent = level.subtitle;
  $('level-label').textContent = `FASE ${stageNumber(extras.level ?? 0)} / ${level.name.toUpperCase()}`;
  $('boss-hud').hidden = !extras.bossHp;
  if (extras.bossHp) {
    $('boss-fill').style.width = `${extras.bossHp / (extras.bossMaxHp ?? 360) * 100}%`;
    $('boss-phase').textContent = extras.enraged ? 'FÚRIA · MANTENHA DISTÂNCIA' : extras.level === 2 ? 'GUARDIÃO DA FUNDIÇÃO' : 'GUARDIÃO DA FORTALEZA';
  }
}
export function renderStageSelect(selected: number, unlocked: number, records: number[]) {
  const container = $('stage-select');
  // Buttons remain mounted so scene listeners survive every menu transition.
  if (!container.children.length) container.innerHTML = LEVELS.map((level, i) => `<button id="stage-${i}" class="stage-card"><span class="stage-number">${stageNumber(i)}</span><strong>${level.name}</strong><small></small></button>`).join('');
  LEVELS.forEach((_, i) => {
    const button = $(`stage-${i}`) as HTMLButtonElement;
    button.disabled = i > unlocked;
    button.hidden = Math.floor(i / 3) !== Math.floor(selected / 3);
    button.classList.toggle('selected', i === selected);
    button.setAttribute('aria-pressed', String(i === selected));
    button.querySelector('small')!.textContent = i > unlocked ? 'BLOQUEADA' : records[i] ? `RECORDE ${records[i]}` : i === selected ? 'SELECIONADA' : 'DISPONÍVEL';
  });
  const first = Math.floor(selected / 3) * 3;
  $('stage-page').textContent = `${stageNumber(first)}–${stageNumber(Math.min(first + 2, LEVELS.length - 1))} / ${LEVELS.length} FASES`;
  ($('stage-prev') as HTMLButtonElement).disabled = first === 0;
  ($('stage-next') as HTMLButtonElement).disabled = first + 3 > unlocked;
}
export function showScreen(screen: Screen, score = 0, best = 0, levelIndex = 0) {
  $('overlay').hidden = false;
  const content = {
    start: ['CAMPANHA · DISTRITO 07', 'NEON<span>DISTRICT</span>', 'Dez territórios até a fortaleza. Escolha sua fase.<br>Combo: J / espaço · Especial: K · Custo: 35 energia', 'INICIAR JOGO &nbsp; →'],
    pause: ['RESPIRE. A RUA PODE ESPERAR.', 'EM<span>PAUSA</span>', 'Seu progresso está aqui.<br>Volte quando estiver pronto.', 'CONTINUAR &nbsp; →'],
    cleared: [`FASE ${stageNumber(levelIndex)} · CONCLUÍDA`, 'CAMINHO<span>LIBERADO</span>', `Próximo território desbloqueado. Progresso salvo.<br>Pontuação: ${score} · Recorde: ${best}`, 'PRÓXIMA FASE &nbsp; →'],
    won: ['CAMPANHA · CONCLUÍDA', 'DISTRITO<span>LIBERADO</span>', `O Regente caiu. O amanhecer é seu.<br>Pontuação da fase: ${score} · Recorde: ${best}`, 'JOGAR NOVAMENTE &nbsp; →'],
    lost: ['FIM DE JOGO · TENTE DE NOVO', 'A RUA<span>VENCEU</span>', `Os territórios desbloqueados continuam seus.<br>Pontuação: ${score} · Recorde: ${best}`, 'TENTAR NOVAMENTE &nbsp; →'],
  }[screen];
  ['menu-kicker', 'menu-title', 'menu-description', 'play'].forEach((id, i) => $(id).innerHTML = content[i]);
  $('menu-restart').hidden = screen !== 'pause';
  $('menu-home').hidden = screen === 'start';
  $('stage-select').hidden = screen !== 'start';
  $('stage-navigation').hidden = screen !== 'start';
  $('menu-note').textContent = {
    start: '← →: FASE · ↑ ↓: OPÇÕES · ENTER / ESPAÇO: JOGAR',
    pause: '↑ ↓: OPÇÕES · ENTER / ESPAÇO: CONFIRMAR · ESC: CONTINUAR · R: REINICIAR',
    cleared: 'ESPAÇO OU ENTER: PRÓXIMA FASE · ↑ ↓: OPÇÕES · R: REPETIR · ESC: FASES',
    won: '↑ ↓: OPÇÕES · ENTER / ESPAÇO: CONFIRMAR · R: REPETIR · ESC: FASES',
    lost: '↑ ↓: OPÇÕES · ENTER / ESPAÇO: CONFIRMAR · R: TENTAR NOVAMENTE · ESC: FASES',
  }[screen];
  $('play').focus({ preventScroll: true });
  $('status').textContent = { start: 'ESCOLHA SEU TERRITÓRIO', pause: 'JOGO PAUSADO', cleared: 'PRÓXIMA FASE DESBLOQUEADA', won: 'DISTRITO LIBERADO', lost: 'FIM DE JOGO' }[screen];
  ($('pause') as HTMLButtonElement).disabled = screen !== 'pause';
  ($('restart') as HTMLButtonElement).disabled = screen === 'start';
}
export function hideScreen() {
  if ($('overlay').contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  $('overlay').hidden = true;
  ($('pause') as HTMLButtonElement).disabled = false;
  ($('restart') as HTMLButtonElement).disabled = false;
  $('status').textContent = 'NA RUA · EM JOGO';
}
export function updateSoundButton(muted: boolean) {
  const button = $('sound');
  button.textContent = muted ? '♪̸' : '♪';
  button.setAttribute('aria-label', muted ? 'Ativar sons' : 'Silenciar sons');
  button.setAttribute('aria-pressed', String(!muted));
}
export function announce(message: string) { $('toast').textContent = message; }
