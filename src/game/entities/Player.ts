import Phaser from 'phaser';
import { Fighter } from './Fighter';
import { PLAYER_MAX_HP } from '../config/gameplay';
export class Player extends Fighter {
  energy = 65;
  lastSpecial = -Infinity;
  constructor(scene: Phaser.Scene, x: number, y: number) { super(scene, x, y, PLAYER_MAX_HP, 0xd7f76b, false, true); }
}
