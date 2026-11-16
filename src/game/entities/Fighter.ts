import Phaser from 'phaser';
import { drawFighter, type FighterAppearance } from '../rendering/FighterRenderer';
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
  readonly appearance: FighterAppearance = { attack: 'jab', windup: 95, recovery: 190 };
  draw(now: number) { drawFighter(this, now); }
  destroy() { this.graphics.destroy(); }
}
