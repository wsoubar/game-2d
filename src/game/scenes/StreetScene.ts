import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Fighter } from '../entities/Fighter';
import { InputSystem } from '../systems/InputSystem';
import { canAttack, inMeleeRange, isInvulnerable, calculateDamage } from '../systems/CombatSystem';
import { WaveSystem } from '../systems/WaveSystem';
import { ComboSystem, COMBO_WINDOW, canUseSpecial, spendSpecial, SPECIAL_DAMAGE, type ComboStep } from '../systems/ComboSystem';
import { ProgressSystem } from '../systems/ProgressSystem';
import { AudioSystem } from '../systems/AudioSystem';
import { updateEnemyAI, enemyWindup } from '../systems/EnemyAISystem';
import { ItemSystem, pickupReward } from '../systems/ItemSystem';
import { PLAYER_SPEED, PLAYER_INVULNERABILITY, MAX_ENERGY, HIT_ENERGY, KILL_ENERGY } from '../config/gameplay';
import { ARENA_WIDTH, STREET_TOP, STREET_BOTTOM, LEVELS, stageNumber } from '../config/level';
import { WorldRenderer } from './WorldRenderer';
import { announce, hideScreen, showScreen, updateHUD, renderStageSelect, updateSoundButton } from '../ui/HUD';

export class StreetScene extends Phaser.Scene {
  private player!: Player;
  private enemies: Enemy[] = [];
  private controls!: InputSystem;
  private levelIndex = 0;
  private selectedLevel = 0;
  private waves = new WaveSystem(LEVELS[0].waves.map(w => w.enemies.length));
  private mode: 'start' | 'playing' | 'pause' | 'cleared' | 'won' | 'lost' = 'start';
  private clock = 0;
  private score = 0;
  private gate!: Phaser.GameObjects.Graphics;
  private rain!: Phaser.GameObjects.Graphics;
  private telegraphs!: Phaser.GameObjects.Graphics;
  private world!: WorldRenderer;
  private items!: ItemSystem;
  private progress = new ProgressSystem();
  private audio = new AudioSystem(this.progress.data.muted);
  private combo = new ComboSystem();
  private attack: ComboStep | undefined;
  private specialAttack = false;
  private comboUntil = 0;
  private hitStop = 0;
  private killCount = 0;
  private effects: Phaser.GameObjects.GameObject[] = [];
  private messageUntil = 0;
  private handlers: (() => void)[] = [];

  constructor() { super('Street'); }
  create() {
    this.selectedLevel = this.progress.data.unlocked;
    this.levelIndex = this.selectedLevel;
    this.world = new WorldRenderer(this);
    this.world.draw(LEVELS[this.levelIndex]);
    this.player = new Player(this, 235, 466);
    this.controls = new InputSystem(this);
    this.items = new ItemSystem(this);
    this.gate = this.add.graphics().setDepth(580);
    this.telegraphs = this.add.graphics().setDepth(380);
    this.rain = this.add.graphics().setScrollFactor(0).setDepth(590);
    this.cameras.main.setBounds(0, 0, ARENA_WIDTH * 3 + 60, 600);
    this.renderSelection();
    this.bind('play', () => {
      void this.audio.unlock();
      if (this.mode === 'pause') this.resume();
      else if (this.mode === 'cleared') this.startRun(this.levelIndex + 1);
      else this.startRun(this.mode === 'start' ? this.selectedLevel : this.levelIndex);
    });
    this.bind('pause', () => this.pauseRun());
    this.bind('restart', () => this.startRun(this.levelIndex));
    this.bind('menu-restart', () => this.startRun(this.levelIndex));
    this.bind('menu-home', () => this.showHome());
    this.bind('sound', () => {
      this.progress.setMuted(!this.audio.muted); this.audio.setMuted(this.progress.data.muted);
      void this.audio.unlock(); updateSoundButton(this.audio.muted);
    });
    LEVELS.forEach((_, i) => this.bind(`stage-${i}`, () => {
      if (this.mode !== 'start' || i > this.progress.data.unlocked) return;
      this.selectedLevel = i; this.levelIndex = i; this.world.draw(LEVELS[i]); this.renderSelection(); this.refreshHUD();
    }));
    this.bind('stage-prev', () => this.selectStage(Math.max(0, this.selectedLevel - 3)));
    this.bind('stage-next', () => this.selectStage(Math.min(this.progress.data.unlocked, this.selectedLevel + 3)));
    const menuKeyboard = (event: KeyboardEvent) => {
      if (this.mode === 'playing') return;
      const code = event.code;
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'NumpadEnter', 'Escape', 'KeyR'].includes(code)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      if (this.mode === 'start' && (code === 'ArrowLeft' || code === 'ArrowRight')) {
        const index = Phaser.Math.Clamp(this.selectedLevel + (code === 'ArrowRight' ? 1 : -1), 0, this.progress.data.unlocked);
        document.getElementById(`stage-${index}`)?.click();
        document.getElementById(`stage-${index}`)?.focus({ preventScroll: true });
        return;
      }
      const actions = Array.from(document.querySelectorAll<HTMLButtonElement>('#overlay button'))
        .filter(button => !button.disabled && button.getClientRects().length > 0);
      if (code.startsWith('Arrow')) {
        const index = actions.indexOf(document.activeElement as HTMLButtonElement);
        const direction = code === 'ArrowUp' || code === 'ArrowLeft' ? -1 : 1;
        const target = actions[(index + direction + actions.length) % actions.length];
        target?.focus({ preventScroll: true });
        if (target?.classList.contains('stage-card')) target.click();
      } else if (code === 'Escape') {
        if (this.mode === 'pause') this.resume();
        else if (this.mode !== 'start') this.showHome();
      } else if (code === 'KeyR') {
        if (this.mode !== 'start') this.startRun(this.levelIndex);
      } else {
        const focused = document.activeElement as HTMLButtonElement;
        // Confirming a selected territory starts it; choosing it already updates selection.
        if (actions.includes(focused) && !focused.classList.contains('stage-card')) focused.click();
        else {
          if (actions.includes(focused)) focused.click();
          document.getElementById('play')?.click();
        }
      }
    };
    window.addEventListener('keydown', menuKeyboard, true);
    this.handlers.push(() => window.removeEventListener('keydown', menuKeyboard, true));
    const blur = () => { if (this.mode === 'playing') this.pauseRun(); this.controls.clear(); };
    window.addEventListener('blur', blur);
    this.handlers.push(() => window.removeEventListener('blur', blur));
    this.events.once('shutdown', () => { this.handlers.forEach(fn => fn()); this.controls.destroy(); this.audio.destroy(); this.world.clear(); this.items.clear(); });
    this.player.draw(0); this.refreshHUD(); showScreen('start'); updateSoundButton(this.audio.muted);
  }
  private get level() { return LEVELS[this.levelIndex]; }
  private bind(id: string, callback: () => void) {
    const element = document.getElementById(id)!;
    element.addEventListener('click', callback);
    this.handlers.push(() => element.removeEventListener('click', callback));
  }
  private selectStage(index: number) {
    if (this.mode !== 'start') return;
    document.getElementById(`stage-${index}`)?.click();
    document.getElementById(`stage-${index}`)?.focus({ preventScroll: true });
  }
  private renderSelection() { const data = this.progress.data; renderStageSelect(this.selectedLevel, data.unlocked, data.levelBest); }
  private clearActors() {
    this.tweens.killAll(); this.effects.forEach(effect => effect.destroy()); this.effects = [];
    this.enemies.forEach(e => e.destroy()); this.enemies = []; this.items.clear();
    this.player.destroy(); this.gate.clear(); this.telegraphs.clear();
  }
  private showHome() {
    this.clearActors(); this.tweens.resumeAll(); this.controls.clear(); this.mode = 'start';
    this.selectedLevel = this.progress.data.unlocked; this.levelIndex = this.selectedLevel;
    this.player = new Player(this, 235, 466); this.player.draw(0); this.score = 0;
    this.combo.reset(); this.comboUntil = 0; this.waves = new WaveSystem(this.level.waves.map(w => w.enemies.length));
    this.world.draw(this.level); this.cameras.main.setScroll(0, 0); announce('');
    this.renderSelection(); this.refreshHUD(); showScreen('start');
  }
  private startRun(index = this.levelIndex) {
    if (!Number.isInteger(index) || index < 0 || index >= LEVELS.length || index > this.progress.data.unlocked) return;
    void this.audio.unlock();
    this.clearActors(); this.tweens.resumeAll();
    this.levelIndex = index; this.selectedLevel = index; this.world.draw(this.level);
    this.player = new Player(this, 160, 466);
    this.waves = new WaveSystem(this.level.waves.map(w => w.enemies.length)); this.waves.start();
    this.clock = 0; this.score = 0; this.mode = 'playing'; this.hitStop = 0; this.killCount = 0;
    this.combo.reset(); this.attack = undefined; this.specialAttack = false; this.comboUntil = 0;
    this.controls.clear(); this.cameras.main.setScroll(0, 0);
    hideScreen(); this.spawnWave(); this.refreshHUD();
    document.querySelector<HTMLCanvasElement>('canvas')?.focus();
  }
  private spawnWave() {
    // Destroy the previous wave once its death animations and gate traversal finish.
    this.enemies.forEach(enemy => enemy.destroy()); this.enemies = []; this.items.clear();
    const base = this.waves.index * ARENA_WIDTH;
    this.level.waves[this.waves.index].enemies.forEach((kind, i) => {
      const enemy = new Enemy(this, base + 670 + i * 75, STREET_TOP + 35 + i % 3 * 52, kind);
      enemy.slot = i; enemy.lastAttack = this.clock - 500 + i * 180; this.enemies.push(enemy);
    });
    this.items.spawn(base + 395, STREET_BOTTOM - 12, 'score');
    const boss = this.enemies.some(enemy => enemy.kind === 'warden');
    this.message(boss ? 'O REGENTE · ESQUIVE DAS ÁREAS MARCADAS' : `FASE ${stageNumber(this.levelIndex)} · ARENA 0${this.waves.index + 1} · ${this.level.waves[this.waves.index].name}`, boss ? 3500 : 2300);
    this.audio.play(boss ? 'boss' : 'gate');
  }
  private refreshHUD() {
    const boss = this.enemies.find(enemy => enemy.kind === 'warden' && enemy.hp > 0);
    updateHUD(this.player.hp, this.score, this.waves.index, this.waves.remaining, {
      energy: this.player.energy, combo: this.clock < this.comboUntil ? this.combo.index : 0,
      level: this.levelIndex, bossHp: boss?.hp, bossMaxHp: boss?.maxHp, enraged: boss?.enraged,
    });
  }
  private message(text: string, duration = 2000) { announce(text); this.messageUntil = this.clock + duration; }
  private pauseRun() {
    if (this.mode !== 'playing') return;
    this.mode = 'pause'; this.controls.clear(); this.tweens.pauseAll(); showScreen('pause', this.score, this.progress.data.best, this.levelIndex);
  }
  private resume() { this.mode = 'playing'; this.controls.clear(); this.tweens.resumeAll(); hideScreen(); }
  private finish(won: boolean) {
    if (won) this.progress.completeLevel(this.levelIndex, this.score);
    else this.progress.recordScore(this.score);
    this.mode = won ? this.levelIndex === LEVELS.length - 1 ? 'won' : 'cleared' : 'lost';
    this.audio.play(won ? 'win' : 'lose');
    announce(''); this.renderSelection(); showScreen(this.mode, this.score, this.progress.data.best, this.levelIndex);
  }
  update(_time: number, delta: number) {
    if (!this.player) return;
    if (this.controls.pause) { if (this.mode === 'playing') this.pauseRun(); else if (this.mode === 'pause') this.resume(); }
    if (this.mode !== 'playing') { if (this.mode === 'start') this.drawRain(_time); return; }
    const dt = Math.min(delta, 40) / 1000;
    if (this.hitStop > 0) { this.hitStop -= dt * 1000; return; }
    this.clock += dt * 1000;
    const now = this.clock;
    if (now >= this.messageUntil) announce('');
    const p = this.player;
    if (p.hp <= 0) {
      p.draw(now); this.enemies.forEach(e => e.draw(now));
      if (now - p.deadAt > 700) this.finish(false);
      return;
    }
    const elapsed = now - p.attackAt;
    if (p.state === 'attack' && !p.attackResolved && elapsed >= (this.specialAttack ? 140 : this.attack?.windup ?? 95)) {
      p.attackResolved = true;
      if (this.specialAttack) this.resolveSpecial();
      else if (this.attack) {
        for (const enemy of this.enemies) if (enemy.hp > 0 && inMeleeRange(p, enemy, this.attack.range, 33)) this.hit(p, enemy, this.attack.damage, this.attack.knockback);
        this.swing(p); this.audio.play('swing');
      }
    }
    const attackDuration = this.specialAttack ? 480 : (this.attack?.windup ?? 95) + (this.attack?.recovery ?? 190);
    if (p.state === 'attack' && elapsed >= attackDuration) { p.state = 'idle'; this.specialAttack = false; }
    if (p.state === 'hurt' && now >= p.hurtUntil) p.state = 'idle';
    if (p.state !== 'attack' && p.state !== 'hurt') {
      const x = this.controls.x, y = this.controls.y, norm = Math.hypot(x, y) || 1;
      p.x += x / norm * PLAYER_SPEED * dt; p.y += y / norm * PLAYER_SPEED * .65 * dt;
      if (x) p.facing = x > 0 ? 1 : -1;
      p.state = x || y ? 'walk' : 'idle';
      if (this.controls.special && canUseSpecial(p.energy, now, p.lastSpecial)) {
        p.energy = spendSpecial(p.energy); p.lastSpecial = now;
        p.attackAt = now; p.attackResolved = false; p.state = 'attack'; this.specialAttack = true;
        Object.assign(p.appearance, { attack: 'special', windup: 140, recovery: 340 });
        p.invulnerableUntil = Math.max(p.invulnerableUntil, now + 480);
        this.combo.reset(); this.comboUntil = 0;
      } else if (this.controls.attack && canAttack(now, p.lastAttack, this.attack?.cooldown ?? 350)) {
        this.attack = this.combo.next(now);
        Object.assign(p.appearance, { attack: ['jab', 'hook', 'finisher'][this.attack.index - 1], windup: this.attack.windup, recovery: this.attack.recovery });
        this.comboUntil = now + COMBO_WINDOW;
        p.lastAttack = now; p.attackAt = now; p.attackResolved = false; p.state = 'attack'; this.specialAttack = false;
      }
    }
    this.applyKnockback(p, dt);
    const left = this.waves.index * ARENA_WIDTH, right = left + ARENA_WIDTH;
    p.x = Phaser.Math.Clamp(p.x, left + 35, this.waves.cleared ? right + 10 : right - 50);
    p.y = Phaser.Math.Clamp(p.y, STREET_TOP + 20, STREET_BOTTOM);
    this.telegraphs.clear();
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) { enemy.draw(now); continue; }
      const wasEnraged = enemy.enraged;
      updateEnemyAI(enemy, p, this.enemies, now, dt);
      if (enemy.enraged && !wasEnraged) { this.message('O REGENTE · FÚRIA · ATAQUES MAIS RÁPIDOS', 2200); this.audio.play('boss'); }
      if (enemy.state === 'attack') this.resolveEnemyAttack(enemy, now, dt);
      this.applyKnockback(enemy, dt);
      enemy.x = Phaser.Math.Clamp(enemy.x, left + 30, right - 30);
      enemy.y = Phaser.Math.Clamp(enemy.y, STREET_TOP + 20, STREET_BOTTOM);
      enemy.draw(now);
    }
    this.items.update(p.x, p.y, now, kind => {
      const reward = pickupReward(kind, p.hp, p.maxHp); p.hp = reward.hp; this.score += reward.score;
      this.audio.play('pickup'); this.floatingText(p.x, p.y - 88, kind === 'heal' ? '+28 VIDA' : '+250', '#a9e9be');
    });
    p.draw(now);
    this.cameras.main.scrollX = Phaser.Math.Linear(this.cameras.main.scrollX, Phaser.Math.Clamp(p.x - 400, 0, ARENA_WIDTH * 3 - 1060), .065);
    this.drawGate(now); this.drawRain(now); this.refreshHUD();
    if (p.hp <= 0) return;
    if (this.waves.finished) { this.score += 500 + p.hp * 5; this.refreshHUD(); this.finish(true); }
    else if (this.waves.cleared && p.x >= right - 12) { this.waves.advance(); this.spawnWave(); this.refreshHUD(); }
  }
  private resolveEnemyAttack(enemy: Enemy, now: number, dt: number) {
    const elapsed = now - enemy.attackAt, windup = enemyWindup(enemy);
    const p = this.player;
    Object.assign(enemy.appearance, { attack: enemy.attackStyle === 'melee' ? 'jab' : enemy.attackStyle, windup, recovery: enemy.attackStyle === 'charge' ? 480 : 270 });
    this.drawTelegraph(enemy, Math.min(1, elapsed / windup));
    if (enemy.attackStyle === 'charge') {
      if (elapsed >= windup && elapsed < windup + 300) {
        enemy.x += enemy.attackFacing * (enemy.enraged ? 820 : 680) * dt;
        if (!enemy.attackResolved && inMeleeRange(enemy, p, 70, 30)) {
          enemy.attackResolved = true; this.hit(enemy, p, enemy.stats.damage + 4, 360);
        }
      }
      if (elapsed >= windup + 480) { enemy.state = 'idle'; enemy.attackResolved = true; }
    } else {
      if (elapsed >= windup && !enemy.attackResolved) {
        enemy.attackResolved = true;
        if (enemy.kind === 'runner') enemy.x += enemy.facing * 22;
        if (inMeleeRange(enemy, p, enemy.attackStyle === 'sweep' ? 145 : enemy.stats.range + 15, enemy.attackStyle === 'sweep' ? 62 : 30)) this.hit(enemy, p, enemy.stats.damage, 280);
        this.swing(enemy);
      }
      if (elapsed > windup + 270) enemy.state = 'idle';
    }
  }
  private drawTelegraph(enemy: Enemy, progress: number) {
    if (enemy.attackResolved) return;
    const g = this.telegraphs, boss = enemy.kind === 'warden';
    const range = enemy.attackStyle === 'charge' ? (enemy.enraged ? 820 : 680) * .3 + 70 : boss ? 145 : enemy.stats.range + 15 + (enemy.kind === 'runner' ? 22 : 0);
    const depth = enemy.attackStyle === 'sweep' ? 62 : 30;
    const x = enemy.telegraphX + (enemy.attackFacing < 0 ? -range : 0);
    g.fillStyle(boss ? 0xf4bd67 : 0xe8826c, .05 + progress * .12).fillRect(x, enemy.telegraphY - depth, range, depth * 2);
    g.lineStyle(1, boss ? 0xf4bd67 : 0xe8826c, .3 + progress * .6).strokeRect(x, enemy.telegraphY - depth, range, depth * 2);
    g.fillStyle(boss ? 0xf4bd67 : 0xe8826c, .5).fillRect(x, enemy.telegraphY + depth - 3, range * progress, 3);
  }
  private resolveSpecial() {
    const p = this.player;
    this.audio.play('special'); this.cameras.main.flash(90, 105, 201, 223, false);
    const ring = this.add.graphics().setDepth(574); this.track(ring);
    ring.lineStyle(4, 0x90e7f5, .9).strokeEllipse(p.x, p.y - 29, 290, 105);
    ring.lineStyle(2, 0xe8ffd3, .8).strokeEllipse(p.x, p.y - 29, 250, 82);
    this.fade(ring, 300);
    for (const enemy of this.enemies) if (enemy.hp > 0 && Math.abs(enemy.x - p.x) <= 150 && Math.abs(enemy.y - p.y) <= 65) this.hit(p, enemy, SPECIAL_DAMAGE, 480, true);
  }
  private applyKnockback(f: Fighter, dt: number) { f.x += f.knockX * dt; f.knockX *= Math.max(0, 1 - dt * 12); }
  private hit(source: Fighter, target: Fighter, damage: number, knockback = 260, special = false) {
    if (target.hp <= 0 || isInvulnerable(this.clock, target.invulnerableUntil)) return;
    target.hp = Math.max(0, target.hp - calculateDamage(damage));
    const boss = target instanceof Enemy && target.kind === 'warden';
    const stagger = !boss || special || damage >= 36 || !target.hp;
    if (stagger) { target.state = target.hp ? 'hurt' : 'dead'; target.attackResolved = true; }
    target.hurtUntil = this.clock + (special ? 380 : 210);
    target.invulnerableUntil = this.clock + (target.player ? PLAYER_INVULNERABILITY : 150);
    const direction = special ? Math.sign(target.x - source.x) || source.facing : source.facing;
    target.knockX = direction * knockback * (boss ? .2 : target.heavy ? .55 : 1);
    if (target.player) { this.combo.reset(); this.comboUntil = 0; this.specialAttack = false; }
    else if (!special) this.player.energy = Math.min(MAX_ENERGY, this.player.energy + HIT_ENERGY);
    this.hitStop = special || damage >= 36 ? 65 : 35;
    this.audio.play(target.player ? 'hurt' : 'hit');
    this.cameras.main.shake(target.player || special ? 110 : 55, target.player || special ? .004 : .002);
    this.floatingText(target.x, target.y - 90, `−${damage}`, target.player ? '#ffab9a' : special ? '#8ae6f0' : '#e4ffa1');
    const flash = this.add.graphics().setDepth(575); this.track(flash);
    flash.lineStyle(3, target.player ? 0xff8e82 : 0xe7ff9e);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; flash.lineBetween(target.x + Math.cos(a) * 9, target.y - 43 + Math.sin(a) * 9, target.x + Math.cos(a) * 27, target.y - 43 + Math.sin(a) * 27); }
    this.fade(flash, 160);
    if (!target.hp) {
      target.deadAt = this.clock;
      if (target instanceof Enemy) {
        this.score += target.stats.score; this.waves.enemyDefeated(); this.killCount++;
        if (!special) this.player.energy = Math.min(MAX_ENERGY, this.player.energy + KILL_ENERGY);
        if (this.killCount % 3 === 0 && !this.waves.finished) this.items.spawn(target.x, target.y, 'heal');
        if (this.waves.cleared && !this.waves.finished) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 14);
          this.audio.play('gate'); this.message('ARENA LIMPA · VIDA +14 · AVANCE →', 60000);
        }
      }
    }
    this.refreshHUD();
  }
  private track(effect: Phaser.GameObjects.GameObject) { this.effects.push(effect); }
  private fade(effect: Phaser.GameObjects.Graphics, duration: number) {
    this.tweens.add({ targets: effect, alpha: 0, duration, onComplete: () => this.release(effect) });
  }
  private release(effect: Phaser.GameObjects.GameObject) { this.effects = this.effects.filter(item => item !== effect); effect.destroy(); }
  private floatingText(x: number, y: number, text: string, color: string) {
    const label = this.add.text(x, y, text, { fontFamily: 'monospace', fontSize: 15, fontStyle: 'bold', color, stroke: '#0b0e16', strokeThickness: 4 }).setOrigin(.5).setDepth(576);
    this.track(label); this.tweens.add({ targets: label, y: y - 34, alpha: 0, duration: 650, onComplete: () => this.release(label) });
  }
  private swing(f: Fighter) {
    const slash = this.add.graphics().setDepth(f.y + 1); this.track(slash);
    const finisher = f.player && this.attack?.index === 3;
    slash.lineStyle(finisher ? 6 : 3, f.player ? finisher ? 0xffffff : 0xe4ffa1 : 0xef9b82, .8);
    slash.beginPath(); slash.arc(f.x + f.facing * 28, f.y - 43, finisher ? 43 : 32, f.facing === 1 ? -.9 : Math.PI - .9, f.facing === 1 ? .9 : Math.PI + .9); slash.strokePath();
    this.fade(slash, 140);
  }
  private drawGate(now: number) {
    const g = this.gate.clear(), x = (this.waves.index + 1) * ARENA_WIDTH - 20;
    if (this.waves.cleared) {
      g.lineStyle(4, 0xd7f76b, .6 + Math.sin(now / 200) * .3);
      for (let i = 0; i < 3; i++) { const xx = x - 110 + i * 27; g.lineBetween(xx, 445, xx + 12, 456); g.lineBetween(xx + 12, 456, xx, 467); }
    } else {
      g.lineStyle(2, 0xff8d79, .35 + Math.sin(now / 400) * .15).lineBetween(x, 360, x, 561);
      for (let y = 373; y < 560; y += 25) g.lineBetween(x - 8, y, x + 8, y - 12);
    }
  }
  private drawRain(now: number) {
    this.rain.clear().lineStyle(1, this.levelIndex === 2 ? 0xf6bd80 : 0x8baccb, this.levelIndex === 2 ? .2 : .12);
    for (let i = 0; i < 65; i++) {
      const x = (i * 151 + now * .09) % 1160;
      const y = (i * 97 + now * (this.levelIndex === 2 ? -.06 : .55) + 100000) % 620;
      this.rain.lineBetween(x, y, x - (this.levelIndex === 2 ? 1 : 5), y + (this.levelIndex === 2 ? 3 : 15));
    }
  }
}
