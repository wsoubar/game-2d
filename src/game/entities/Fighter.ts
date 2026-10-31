import Phaser from 'phaser';
import type { Facing, FighterState } from '../types';
export class Fighter {
  hp: number;
  silhouette: 'normal' | 'runner' | 'boss' = 'normal';
  facing: Facing = 1;
  state: FighterState = 'idle';
  lastAttack = -Infinity;
  attackAt = -Infinity;
  attackResolved = true;
  invulnerableUntil = 0;
  hurtUntil = 0;
  deadAt = 0;
  knockX = 0;
  readonly graphics: Phaser.GameObjects.Graphics;
  constructor(public scene: Phaser.Scene, public x: number, public y: number, public maxHp: number, public color: number, public heavy = false, public player = false) {
    this.hp = maxHp;
    this.graphics = scene.add.graphics();
  }
  draw(now: number) {
    const g = this.graphics;
    g.clear().setDepth(this.y);
    const dead = this.hp <= 0;
    if (dead && now - this.deadAt > 500) { g.setVisible(false); return; }
    g.setAlpha(dead ? Math.max(0, 1 - (now - this.deadAt) / 500) : now < this.invulnerableUntil && Math.floor(now / 65) % 2 ? 0.4 : 1);
    const x = Math.round(this.x), y = Math.round(this.y);
    g.fillStyle(0x060910, .45).fillEllipse(x, y + 3, this.heavy ? 58 : 44, 12);
    if (dead) { g.fillStyle(this.color).fillRect(x - 25, y - 14, 50, 13); return; }
    const step = this.state === 'walk' ? Math.sin(now / 75) * 7 : 0;
    const bob = this.state === 'walk' ? Math.abs(Math.sin(now / 75)) * 2 : Math.sin(now / 280) * 1;
    const boss = this.silhouette === 'boss';
    const w = boss ? 46 : this.heavy ? 35 : this.silhouette === 'runner' ? 23 : 26, h = boss ? 55 : this.heavy ? 44 : 36;
    const top = y - (boss ? 80 : 60) - bob;
    const attacking = this.state === 'attack';
    const flash = now < this.hurtUntil;
    g.fillStyle(0x141c2d).fillRect(x - 13, y - 26, 11, 22 + step).fillRect(x + 2, y - 26, 11, 22 - step);
    g.fillStyle(0x0a0e17).fillRect(x - 16, y - 7 + step, 16, 7).fillRect(x + 1, y - 7 - step, 17, 7);
    g.fillStyle(flash ? 0xffffff : this.color).fillRect(x - w / 2, top, w, h);
    g.fillStyle(0xffffff, .15).fillRect(x - w / 2 + 3, top + 3, 5, h - 7);
    g.fillStyle(0x161a26).fillRect(x - w / 2, top + h - 3, w, 5);
    if (this.player) { g.fillStyle(0xebf9b1).fillRect(x - 5, top + 4, 7, 15); g.fillStyle(0x21292a).fillRect(x - 1, top + 9, 7, 4); }
    g.fillStyle(0xd2a48d).fillRect(x - 10, top - 17, 20, 20);
    g.fillStyle(this.player ? 0x202935 : 0x29222f).fillRect(x - 11, top - 20, 22, 9);
    g.fillStyle(this.player ? 0xd7f76b : this.heavy ? 0xc76b9f : 0xef9c71).fillRect(x - 11, top - 12, 22, 4);
    g.fillStyle(0x111722).fillRect(x + this.facing * 5 - 2, top - 6, 4, 3);
    if (boss) {
      g.fillStyle(0x312a30).fillRect(x - 14, top - 14, 28, 15);
      g.fillStyle(this.hp <= this.maxHp / 2 ? 0xff7b6c : 0xf4bd67).fillRect(x - 12, top - 11, 24, 4);
      g.fillStyle(0xf4bd67).fillRect(x - 13, top - 24, 26, 5).fillRect(x - 13, top - 30, 5, 7).fillRect(x - 3, top - 33, 6, 10).fillRect(x + 8, top - 30, 5, 7);
      g.fillStyle(0x343341).fillRect(x - w / 2, top + 2, 11, 12).fillRect(x + w / 2 - 11, top + 2, 11, 12);
    } else if (this.silhouette === 'runner') {
      g.fillStyle(this.color).fillRect(x - 12, top - 20, 24, 8);
      g.fillStyle(0x1c2835).fillRect(x - 11, top - 6, 22, 8);
      g.fillStyle(0x9af0ff).fillRect(x - 7, top - 11, 14, 3);
    }
    const extend = attacking ? boss ? 34 : 24 : 0;
    g.fillStyle(flash ? 0xffffff : this.color).fillRect(x + this.facing * (w / 2 + extend / 2) - (10 + extend) / 2, top + 6, 10 + extend, 12);
    g.fillStyle(0xd2a48d).fillRect(x + this.facing * (w / 2 + 5 + extend) - 6, top + 7, 12, 11);
    g.fillStyle(this.color).fillRect(x - this.facing * (w / 2 + 5) - 5, top + 5, 10, 21);
    if (this.hp < this.maxHp && !this.player) {
      g.fillStyle(0x0b0e17).fillRect(x - 21, top - (boss ? 44 : 32), 42, 4);
      g.fillStyle(this.color).fillRect(x - 21, top - (boss ? 44 : 32), 42 * this.hp / this.maxHp, 4);
    }
    if (attacking && !this.player) { g.lineStyle(2, 0xf79372, .8).strokeEllipse(x, y + 2, 52, 14); }
  }
  destroy() { this.graphics.destroy(); }
}
