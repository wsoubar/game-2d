import Phaser from 'phaser';
import { Fighter } from './Fighter';
import { ENEMY_STATS } from '../config/gameplay';
import type { EnemyKind } from '../types';
export class Enemy extends Fighter {
  readonly stats;
  enraged = false;
  attackCount = 0;
  attackStyle: 'melee' | 'sweep' | 'charge' = 'melee';
  attackFacing: 1 | -1 = -1;
  telegraphX = 0;
  telegraphY = 0;
  slot = 0;
  constructor(scene: Phaser.Scene, x: number, y: number, public kind: EnemyKind) {
    super(scene, x, y, ENEMY_STATS[kind].hp, { brawler: 0xe18462, bruiser: 0xb974b4, runner: 0x69c9df, warden: 0xf4bd67 }[kind], kind === 'bruiser' || kind === 'warden');
    this.stats = ENEMY_STATS[kind];
    this.facing = -1;
    this.silhouette = kind === 'warden' ? 'boss' : kind === 'runner' ? 'runner' : 'normal';

  }
}
