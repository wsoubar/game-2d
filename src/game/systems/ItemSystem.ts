import Phaser from 'phaser';
import type { ItemKind } from '../utils/pickup';
export { pickupReward } from '../utils/pickup';
export type { ItemKind } from '../utils/pickup';
export interface Pickup { x: number; y: number; kind: ItemKind; graphic: Phaser.GameObjects.Graphics }
export class ItemSystem {
  readonly items: Pickup[] = [];
  constructor(private scene: Phaser.Scene) {}
  spawn(x: number, y: number, kind: ItemKind) {
    this.items.push({x, y, kind, graphic: this.scene.add.graphics()});
  }
  update(x: number, y: number, now: number, onPickup: (kind: ItemKind) => void) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      if (Math.abs(item.x - x) < 30 && Math.abs(item.y - y) < 22) {
        item.graphic.destroy(); this.items.splice(i, 1); onPickup(item.kind); continue;
      }
      const g = item.graphic.clear().setDepth(item.y);
      const bob = Math.sin(now / 230) * 3;
      g.fillStyle(0x000000, .3).fillEllipse(item.x, item.y + 3, 27, 8);
      g.lineStyle(1, item.kind === 'heal' ? 0x9ee7b4 : 0xf6d27e, .5).strokeEllipse(item.x, item.y + 1, 36, 12);
      g.fillStyle(item.kind === 'heal' ? 0xe6eee9 : 0xf4bd67).fillRect(item.x - 10, item.y - 25 + bob, 20, 18);
      g.fillStyle(item.kind === 'heal' ? 0x409d76 : 0x926127);
      if (item.kind === 'heal') { g.fillRect(item.x - 2, item.y - 22 + bob, 4, 12); g.fillRect(item.x - 6, item.y - 18 + bob, 12, 4); }
      else g.fillRect(item.x - 6, item.y - 21 + bob, 12, 3);
    }
  }
  clear() { this.items.forEach(item => item.graphic.destroy()); this.items.length = 0; }
}
