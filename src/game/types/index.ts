export type Facing = -1 | 1;
export type FighterState = 'idle' | 'walk' | 'attack' | 'hurt' | 'dead';
export type EnemyKind = 'brawler' | 'bruiser' | 'runner' | 'warden';

export interface Point {
  x: number;
  y: number;
}

export interface MeleeAttacker extends Point {
  facing: Facing;
}

export interface Rect extends Point {
  width: number;
  height: number;
}
