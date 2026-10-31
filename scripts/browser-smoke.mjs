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
  await page.screenshot({ path: resolve(output, 'menu.png'), fullPage: true });
  assert.equal(await page.locator('#stage-1').isDisabled(), true);
  assert.equal(await page.locator('#stage-2').isDisabled(), true);
  await page.getByRole('button', { name: /INICIAR JOGO/ }).click();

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
  await page.getByRole('button', { name: /CONTINUAR/ }).click();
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

  // Start each stage through the visible UI; accelerate only frames and reposition
  // the player to keep the test quick while normal damage/cooldowns/gates run.
  await page.getByRole('button', { name: 'Reiniciar fase', exact: true }).click();
  for (let stage = 0; stage < 3; stage++) {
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
    assert.equal(result.mode, stage === 2 ? 'won' : 'cleared');
    assert.equal(result.remaining, 0);
    assert.equal(result.arenas.length, 3);
    assert.ok(result.combos.includes(3));
    if (stage < 2) {
      assert.equal(result.progress.unlocked, stage + 1);
      await page.getByRole('button', { name: /PRÓXIMA FASE/ }).click();
    } else {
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
  await page.getByRole('button', { name: 'SELECIONAR FASE' }).click();
  assert.equal(await page.locator('#stage-2').isDisabled(), false);
  await page.locator('#sound').click();
  await page.reload();
  await page.waitForSelector('canvas');
  await page.waitForTimeout(200);
  assert.equal(await page.locator('#stage-2').isDisabled(), false);
  assert.equal(await page.locator('#stage-2').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false');

  await page.locator('#stage-1').click();
  await page.getByRole('button', { name: /INICIAR JOGO/ }).click();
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
  assert.equal(restored.unlocked, 2);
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
  assert.equal(loss.unlocked, 2);
  console.log('AI damage and loss', loss);

  await page.getByRole('button', { name: /TENTAR NOVAMENTE/ }).click();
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
} finally {
  await browser?.close();
  server?.kill('SIGTERM');
}
