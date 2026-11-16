import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const url = process.env.TEST_URL || 'http://127.0.0.1:4175';
const server = process.env.TEST_URL
  ? undefined
  : spawn(process.execPath, [
    resolve(root, 'node_modules/vite/bin/vite.js'),
    '--host', '127.0.0.1', '--port', '4175', '--strictPort',
  ], { cwd: root, stdio: 'pipe' });

let serverOutput = '';
server?.stdout.on('data', data => serverOutput += data);
server?.stderr.on('data', data => serverOutput += data);

let browser;
const output = resolve(root, 'test-results');

try {
  await mkdir(output, { recursive: true });

  if (server) {
    let ready = false;
    for (let i = 0; i < 60; i++) {
      if (server.exitCode !== null) throw new Error(`Vite failed: ${serverOutput}`);
      try {
        const result = await fetch(url);
        if (result.ok) {
          ready = true;
          break;
        }
      } catch { /* Wait for the local server. */ }
      await new Promise(resolve => setTimeout(resolve, 150));
    }
    if (!ready) throw new Error(`Vite did not start: ${serverOutput}`);
  }

  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto(url);
  await page.waitForSelector('canvas');
  await page.waitForTimeout(300);
  for (const [width, height] of [[1920, 1080], [1366, 768], [1280, 720], [1024, 600]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(200);
    const fit = await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const arena = rect('.viewport'), canvas = rect('canvas'), menu = rect('.menu-inner');
      return {
        pageFits: document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth,
        canvasFillsWidth: Math.abs(canvas.width - arena.width) <= 2,
        canvasFits: canvas.top >= arena.top - 1 && canvas.bottom <= arena.bottom + 1 && canvas.left >= arena.left - 1 && canvas.right <= arena.right + 1,
        menuFits: menu.top >= arena.top - 1 && menu.bottom <= arena.bottom + 1,
      };
    });
    await page.screenshot({ path: resolve(output, `desktop-${width}x${height}.png`), fullPage: true });
    assert.deepEqual(fit, { pageFits: true, canvasFillsWidth: true, canvasFits: true, menuFits: true }, `desktop ${width}x${height}`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: resolve(output, 'menu.png'), fullPage: true });
  assert.equal(await page.locator('#stage-1').isDisabled(), true);
  assert.equal(await page.locator('#stage-2').isDisabled(), true);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#stage-0').getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('Enter');

  await page.keyboard.down('d');
  await page.waitForTimeout(250);
  await page.keyboard.up('d');
  const movedRight = await page.evaluate(async () => {
    const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
    return game.scene.getScene('Street').player.x > 160;
  });
  assert.equal(movedRight, true);

  await page.keyboard.down('j');
  await page.waitForTimeout(900);
  await page.keyboard.up('j');
  const keyboardCombo = await page.evaluate(async () => {
    const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
    return game.scene.getScene('Street').combo.index;
  });
  assert.ok(keyboardCombo > 0);
  await page.keyboard.press('Escape');
  assert.match(await page.locator('#menu-title').innerText(), /PAUSA/);
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('#menu-restart').evaluate(button => button === document.activeElement), true);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  await page.keyboard.press('Escape');
  await page.locator('#overlay').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  await page.getByRole('button', { name: 'Reiniciar fase', exact: true }).click();
  console.log('real keyboard movement, combo and pause passed');

  const basic = await page.evaluate(async () => {
    const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
    game.loop.stop();
    const scene = game.scene.getScene('Street');

    // Exercise the radial strike on both sides, regardless of facing.
    const targets = scene.enemies.slice(0, 2);
    targets.forEach((enemy, index) => {
      enemy.x = scene.player.x + (index ? 75 : -75);
      enemy.y = scene.player.y;
    });
    const initial = scene.player.energy;
    scene.controls.keys.K.isDown = true;
    scene.update(0, 40);
    const spent = scene.player.energy;
    for (let i = 0; i < 30; i++) scene.update(i * 40, 40);
    scene.controls.clear();
    const radialDefeats = targets.filter(enemy => enemy.hp === 0).length;
    const specialScore = scene.score;

    const item = scene.items.items.find(item => item.kind === 'score');
    scene.player.x = item.x;
    scene.player.y = item.y;
    scene.update(0, 40);
    scene.player.hp = 70;
    scene.items.spawn(scene.player.x, scene.player.y, 'heal');
    scene.update(0, 40);
    const picked = { score: scene.score - specialScore, hp: scene.player.hp };

    scene.pauseRun();
    const clock = scene.clock;
    for (let i = 0; i < 100; i++) scene.update(0, 40);
    const frozen = scene.clock === clock;
    scene.resume();
    scene.startRun(1);

    return {
      initial,
      spent,
      radialDefeats,
      picked,
      frozen,
      locked: scene.levelIndex === 0,
      audio: scene.audio.context?.state,
    };
  });
  assert.equal(basic.initial, 65);
  assert.equal(basic.spent, 30);
  assert.equal(basic.radialDefeats, 2);
  assert.equal(basic.picked.score, 250);
  assert.equal(basic.picked.hp, 98);
  assert.equal(basic.frozen, true);
  assert.equal(basic.locked, true);
  console.log('special, pickups, pause, locked stage, audio', basic);

  // Capture all five silhouettes in both directions and representative animation poses.
  for (const sheet of [0, 1]) {
    await page.evaluate(async sheet => {
      const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
      const { Player } = await import('/src/game/entities/Player.ts');
      const { Enemy } = await import('/src/game/entities/Enemy.ts');
      const scene = game.scene.getScene('Street');
      scene.cameras.main.flashEffect.reset();
      scene.cameras.main.shakeEffect.reset();
      const previous = scene.children.list.map(object => [object, object.visible]);
      previous.forEach(([object]) => object.setVisible(false));
      const created = [];
      created.push(scene.add.graphics().setDepth(-200).fillStyle(0x202b3b).fillRect(0, 0, 1120, 600));
      const names = ['PROTAGONISTA', 'BRIGÃO', 'BRUTAMONTES', 'CORREDOR', 'REGENTE'];
      const states = sheet ? ['walk', 'hurt', 'attack'] : ['idle', 'attack', 'dead'];
      for (let col = 0; col < 5; col++) {
        created.push(scene.add.text(110 + col * 220, 17, names[col], { fontSize: '14px', color: '#dce6f0' }).setOrigin(.5));
        for (let row = 0; row < 3; row++) {
          const fighter = col === 0 ? new Player(scene, 110, 200) : new Enemy(scene, 110, 200, ['brawler', 'bruiser', 'runner', 'warden'][col - 1]);
          fighter.x = 110 + col * 220; fighter.y = 198 + row * 180;
          fighter.facing = sheet ? -1 : 1; fighter.state = states[row];
          if (fighter.state === 'dead') { fighter.hp = 0; fighter.deadAt = 780; }
          if (fighter.state === 'hurt') fighter.hurtUntil = 1140;
          fighter.attackAt = 840;
          Object.assign(fighter.appearance, { attack: sheet ? 'special' : 'finisher', windup: 100, recovery: 290 });
          fighter.draw(1000); created.push(fighter.graphics);
          created.push(scene.add.text(fighter.x, fighter.y + 20, states[row], { fontSize: '12px', color: '#9cafc4' }).setOrigin(.5));
        }
      }
      scene.__restorePortraits = () => {
        created.forEach(object => object.destroy());
        previous.forEach(([object, visible]) => object.setVisible(visible));
      };
    }, sheet);
    // The stopped game loop needs one render without advancing gameplay.
    await page.evaluate(async () => {
      const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
      game.renderer.preRender();
      game.scene.render(game.renderer);
      game.renderer.postRender();
    });
    await page.locator('canvas').screenshot({ path: resolve(output, `characters-${sheet}.png`) });
    await page.evaluate(async () => {
      const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
      const scene = game.scene.getScene('Street'); scene.__restorePortraits(); delete scene.__restorePortraits;
    });
  }

  // Start each stage through the visible UI; accelerate only frames and reposition
  // the player to keep the test quick while normal damage/cooldowns/gates run.
  await page.getByRole('button', { name: 'Reiniciar fase', exact: true }).click();
  for (let stage = 0; stage < 10; stage++) {
    await page.evaluate(async () => {
      const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
      const scene = game.scene.getScene('Street');
      scene.cameras.main.flashEffect.reset();
      scene.player.draw(scene.clock); scene.enemies.forEach(enemy => enemy.draw(scene.clock));
      game.renderer.preRender(); game.scene.render(game.renderer); game.renderer.postRender();
    });
    await page.locator('canvas').screenshot({ path: resolve(output, `stage-${String(stage + 1).padStart(2, '0')}.png`) });
    const result = await page.evaluate(async () => {
      const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
      const scene = game.scene.getScene('Street');
      const arenas = new Set();
      const combos = new Set();
      const bossStyles = new Set();
      let enraged = false;
      let bossSeen = false;

      for (let i = 0; i < 16000 && scene.mode === 'playing'; i++) {
        arenas.add(scene.waves.index);
        const enemy = scene.enemies.find(enemy => enemy.hp > 0);
        if (scene.waves.cleared) {
          scene.player.x = (scene.waves.index + 1) * 1060 - 5;
        } else if (enemy) {
          scene.player.x = enemy.x - 48;
          scene.player.y = enemy.y;
          scene.player.facing = 1;
          if (enemy.kind === 'warden') {
            bossSeen = true;
            bossStyles.add(enemy.attackStyle);
            enraged ||= enemy.enraged;
          }
        }
        scene.controls.keys.J.isDown = true;
        scene.update(i * 40, 40);
        combos.add(scene.combo.index);
      }

      return {
        mode: scene.mode,
        stage: scene.levelIndex,
        hp: scene.player.hp,
        score: scene.score,
        remaining: scene.waves.remaining,
        arenas: [...arenas],
        combos: [...combos],
        bossSeen,
        enraged,
        bossStyles: [...bossStyles],
        progress: scene.progress.data,
      };
    });
    console.log('stage outcome', result);
    assert.equal(result.stage, stage);
    assert.equal(result.mode, stage === 9 ? 'won' : 'cleared');
    assert.equal(result.remaining, 0);
    assert.equal(result.arenas.length, 3);
    assert.ok(result.combos.includes(3));
    if (stage < 9) {
      assert.equal(result.progress.unlocked, stage + 1);
      assert.equal(await page.getByRole('button', { name: /PRÓXIMA FASE/ }).isVisible(), true);
      assert.match(await page.locator('#menu-note').innerText(), /ESPAÇO OU ENTER: PRÓXIMA FASE/);
      // Holding the attack key at completion must not skip the result screen.
      await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', repeat: true, bubbles: true, cancelable: true })));
      assert.equal(await page.locator('#overlay').isVisible(), true);
      await page.keyboard.press(stage % 2 === 0 ? 'Space' : 'Enter');
      assert.equal(await page.locator('#overlay').isVisible(), false);
      const next = await page.evaluate(async () => {
        const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
        const scene = game.scene.getScene('Street');
        return { level: scene.levelIndex, mode: scene.mode, state: scene.player.state };
      });
      assert.deepEqual(next, { level: stage + 1, mode: 'playing', state: 'idle' });
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('#overlay').isVisible(), false);
    }
    if (stage === 2 || stage === 9) {
      assert.equal(result.bossSeen, true);
      assert.equal(result.enraged, true);
      assert.ok(result.bossStyles.includes('sweep'));
      assert.ok(result.bossStyles.includes('charge'));
    }
  }

  await page.evaluate(async () => {
    const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
    game.loop.start(game.step.bind(game));
  });
  await page.screenshot({ path: resolve(output, 'win.png'), fullPage: true });
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('#menu-home').evaluate(button => button === document.activeElement), true);
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#stage-9').isDisabled(), false);
  await page.locator('#sound').click();
  await page.reload();
  await page.waitForSelector('canvas');
  await page.waitForTimeout(200);
  assert.equal(await page.locator('#stage-9').isDisabled(), false);
  assert.equal(await page.locator('#stage-9').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false');

  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('#stage-8').getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#stage-9').getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Fases anteriores', exact: true }).focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#overlay').isVisible(), true);
  assert.equal(await page.locator('#stage-6').getAttribute('aria-pressed'), 'true');
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Fases anteriores', exact: true }).click();
  assert.equal(await page.locator('#stage-0').getAttribute('aria-pressed'), 'true');
  await page.getByRole('button', { name: 'Próximas fases', exact: true }).click();
  assert.equal(await page.locator('#stage-3').isVisible(), true);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('#stage-2').isVisible(), true);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.locator('#stage-0').getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('#stage-1').getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('Space');
  const restored = await page.evaluate(async () => {
    const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
    game.loop.stop();
    const scene = game.scene.getScene('Street');
    return {
      stage: scene.levelIndex,
      unlocked: scene.progress.data.unlocked,
      records: scene.progress.data.levelBest,
      audioMuted: scene.audio.muted,
    };
  });
  assert.equal(restored.stage, 1);
  assert.equal(restored.unlocked, 9);
  assert.ok(restored.records.every(score => score > 0));
  assert.equal(restored.audioMuted, true);
  console.log('reload persistence and selection', restored);
  await page.screenshot({ path: resolve(output, 'docks.png'), fullPage: true });

  const loss = await page.evaluate(async () => {
    const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
    const scene = game.scene.getScene('Street');
    for (let i = 0; i < 7000 && scene.mode === 'playing'; i++) scene.update(i * 40, 40);
    return { mode: scene.mode, hp: scene.player.hp, unlocked: scene.progress.data.unlocked };
  });
  assert.equal(loss.mode, 'lost');
  assert.equal(loss.hp, 0);
  assert.equal(loss.unlocked, 9);
  console.log('AI damage and loss', loss);

  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#stage-select').isVisible(), true);
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Pausar jogo' }).click();
  await page.keyboard.press('r');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  const restart = await page.evaluate(async () => {
    const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
    const scene = game.scene.getScene('Street');
    return {
      hp: scene.player.hp,
      energy: scene.player.energy,
      score: scene.score,
      wave: scene.waves.index,
      stage: scene.levelIndex,
    };
  });
  assert.deepEqual(restart, { hp: 120, energy: 65, score: 0, wave: 0, stage: 1 });
  await page.getByRole('button', { name: 'Pausar jogo' }).click();
  await page.getByRole('button', { name: 'SELECIONAR FASE' }).click();
  await page.evaluate(async () => {
    const { game } = await import(document.querySelector('script[type="module"][src*="main.ts"]').src);
    game.loop.start(game.step.bind(game));
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: resolve(output, 'mobile.png'), fullPage: true });
  const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  assert.equal(horizontalOverflow, false);
  assert.deepEqual(errors, []);
  console.log('restart, mobile overflow, page errors passed');

  const legacyPage = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  await legacyPage.goto(url);
  await legacyPage.evaluate(() => localStorage.setItem('neon-district.progress.v2', JSON.stringify({
    version: 2, unlocked: 2, best: 3550, levelBest: [2800, 2950, 3550], muted: true,
  })));
  await legacyPage.reload();
  await legacyPage.waitForSelector('#stage-3[aria-pressed="true"]');
  assert.equal(await legacyPage.locator('#stage-3').isDisabled(), false);
  assert.equal(await legacyPage.locator('#stage-4').isDisabled(), true);
  await legacyPage.keyboard.press('Enter');
  assert.match(await legacyPage.locator('#level-label').innerText(), /FASE 04/);
  await legacyPage.getByRole('button', { name: 'Pausar jogo' }).click();
  await legacyPage.screenshot({ path: resolve(output, 'legacy-continued.png'), fullPage: true });
  await legacyPage.close();
  console.log('completed legacy save continues at stage four');
} finally {
  await browser?.close();
  server?.kill('SIGTERM');
}
