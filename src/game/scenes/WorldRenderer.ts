import Phaser from 'phaser';
import { ARENA_WIDTH, type LevelConfig } from '../config/level';

export class WorldRenderer {
  private objects: Phaser.GameObjects.GameObject[] = [];
  constructor(private scene: Phaser.Scene) {}
  clear() { this.objects.forEach(object => object.destroy()); this.objects = []; }
  draw(level: LevelConfig) {
    this.clear();
    const g = this.scene.add.graphics().setDepth(-100);
    this.objects.push(g);
    g.fillStyle(level.tint).fillRect(0, 0, 3300, 600);
    // Deterministic skyline and windows keep the entire setting asset-free.
    for (let i = 0; i < 35; i++) {
      const x = i * 107 - 20, h = 80 + (i * 67 % 150);
      g.fillStyle(i % 2 ? 0x1b2332 : 0x202638).fillRect(x, 260 - h, 95, h + 100);
      g.fillStyle(0x827b68, .35);
      for (let row = 0; row < 9; row++) for (let col = 0; col < 5; col++) if ((row * 7 + col * 3 + i) % 4 === 0) g.fillRect(x + 12 + col * 16, 273 - h + row * 23, 5, 10);
    }
    for (let arena = 0; arena < 3; arena++) {
      const b = arena * ARENA_WIDTH;
      g.fillStyle(0x29303d).fillRect(b, 160, 360, 213);
      g.fillStyle(0x384151).fillRect(b + 4, 165, 350, 8);
      g.fillStyle(0x1a202b).fillRect(b + 380, 195, 340, 180);
      g.fillStyle(0x2d2d37).fillRect(b + 735, 118, 300, 260);
      g.lineStyle(1, 0x63606a, .15);
      for (let y = 185; y < 365; y += 18) { g.lineBetween(b, y, b + 360, y); for (let x = 0; x < 360; x += 42) g.lineBetween(b + x + (y % 36 ? 21 : 0), y, b + x + (y % 36 ? 21 : 0), y + 18); }
      // Storefront and metal shutter.
      g.fillStyle(0x121720).fillRect(b + 48, 235, 240, 136);
      g.fillStyle(0x303540).fillRect(b + 56, 244, 224, 120);
      g.lineStyle(2, 0x151d28);
      for (let y = 248; y < 360; y += 8) g.lineBetween(b + 57, y, b + 279, y);
      this.sign(b + 167, 211, level.signs[arena], level.accent, 25);
      this.sign(b + 168, 230, level.theme === 'street' ? 'OPEN LATE  /  24 HOURS' : level.theme === 'docks' ? 'DOCK AUTHORITY / 09' : level.theme === 'foundry' ? 'STEEL WORKS / DANGER' : level.subtitle.toUpperCase(), '#9b8c9a', 8);
      // Fire escape, lit windows, doors.
      for (let k = 0; k < 3; k++) {
        g.fillStyle(0x111723).fillRect(b + 760 + k * 85, 156, 58, 75);
        g.fillStyle(0x826a58, .6).fillRect(b + 766 + k * 85, 162, 45, 58);
        g.fillStyle(0x242634).fillRect(b + 787 + k * 85, 158, 4, 73);
      }
      g.fillStyle(0x101722).fillRect(b + 826, 271, 96, 101);
      g.fillStyle(0x384048).fillRect(b + 832, 277, 84, 95);
      g.fillStyle(0x181d28).fillRect(b + 840, 284, 68, 48);
      g.fillStyle(0xc7cc9a).fillRect(b + 898, 341, 5, 4);
      this.sign(b + 880, 254, 'NO ENTRY', '#b4bd9b', 10);
      g.lineStyle(3, 0x111824).lineBetween(b + 410, 254, b + 696, 254);
      for (let x = 420; x < 700; x += 24) g.lineBetween(b + x, 227, b + x, 254);
      g.lineBetween(b + 450, 254, b + 590, 340);
      g.lineBetween(b + 485, 254, b + 625, 340);
      for (let i = 0; i < 8; i++) g.lineBetween(b + 454 + i * 18, 260 + i * 11, b + 487 + i * 18, 260 + i * 11);
      this.sign(b + 530, 305, level.theme === 'foundry' ? 'THE REGENT AWAITS' : level.theme === 'docks' ? 'NO SAFE HARBOR' : 'THE NIGHT IS OURS', '#6d6379', 18, -.06);
      if (level.theme === 'docks') {
        g.fillStyle(0x253f4b).fillRect(b + 35, 283, 280, 87);
        g.lineStyle(2, 0x3b5962);
        for (let x = 48; x < 310; x += 17) g.lineBetween(b + x, 288, b + x, 367);
        this.sign(b + 170, 324, 'CARGO / 07', '#83b9c6', 16);
        g.lineStyle(5, 0x141e29).lineBetween(b + 580, 100, b + 580, 218).lineBetween(b + 580, 100, b + 720, 100);
        g.lineStyle(2, 0x576d76).lineBetween(b + 702, 100, b + 702, 185);
      } else if (level.theme === 'foundry') {
        for (let i = 0; i < 3; i++) {
          g.fillStyle(0x34313a).fillRect(b + 390 + i * 83, 124, 32, 247);
          g.fillStyle(0x171e28).fillRect(b + 386 + i * 83, 123, 40, 8);
          g.fillStyle(0xfca365, .2).fillRect(b + 394 + i * 83, 300, 24, 66);
        }
        g.lineStyle(5, 0x53505a).lineBetween(b + 738, 278, b + 1028, 278);
        this.sign(b + 880, 300, 'HIGH VOLTAGE', '#e4a074', 13);
      }
      this.landmark(g, level, b);
      // Sidewalk, tarmac and wet neon reflections.
      g.fillStyle(0x3c4553).fillRect(b, 373, ARENA_WIDTH, 18);
      g.fillStyle(0x151e2b).fillRect(b, 391, ARENA_WIDTH, 209);
      g.fillStyle(0x69788a).fillRect(b, 378, ARENA_WIDTH, 3);
      g.fillStyle(0x262d36).fillRect(b, 391, ARENA_WIDTH, 3);
      g.lineStyle(1, 0x48505c, .2);
      for (let x = 0; x < ARENA_WIDTH; x += 100) g.lineBetween(b + x, 380, b + x - 20, 392);
      for (let i = 0; i < 65; i++) {
        const x = b + (i * 73 % 1050), y = 405 + (i * 31 % 170);
        g.fillStyle(i % 3 ? 0x89948b : 0xd494ac, i % 3 ? .06 : .1).fillRect(x, y, 8 + i % 9 * 9, 2);
      }
      g.fillStyle(0x7c6c71, .15).fillEllipse(b + 172, 435, 224, 16);
      g.fillStyle(0xd29ab7, .07).fillEllipse(b + 168, 475, 150, 22);
      g.fillStyle(0xb1b79b, .16);
      for (let i = 0; i < 5; i++) g.fillRect(b + 130 + i * 230, 571, 94, 4);
      // Street light and dumpster.
      g.fillStyle(0x111722).fillRect(b + 708, 211, 7, 174).fillRect(b + 680, 205, 40, 7);
      g.fillStyle(0xe6ddad).fillRect(b + 678, 211, 28, 4);
      g.fillStyle(0xdfe6bb, .025).fillTriangle(b + 691, 215, b + 601, 418, b + 786, 418);
      g.fillStyle(0x2d433f).fillRect(b + 407, 330, 77, 47);
      g.fillStyle(0x3d5550).fillRect(b + 401, 326, 89, 8);
      g.fillStyle(0x152922).fillRect(b + 416, 342, 5, 30).fillRect(b + 470, 342, 5, 30);
      g.fillStyle(0x0b1119).fillRect(b + 412, 375, 10, 8).fillRect(b + 472, 375, 10, 8);
      this.sign(b + 953, 346, `SECTOR 0${arena + 1}`, '#707886', 9);
    }
    // Overhead cables.
    g.lineStyle(2, 0x080e18, .9);
    for (let x = 0; x < 3300; x += 420) { g.beginPath(); g.moveTo(x, 100); g.lineTo(x + 210, 137); g.lineTo(x + 420, 115); g.strokePath(); }
  }
  private landmark(g: Phaser.GameObjects.Graphics, level: LevelConfig, b: number) {
    const accent = Number.parseInt(level.accent.slice(1), 16);
    switch (level.theme) {
      case 'market':
        for (let i = 0; i < 4; i++) {
          const x = b + 30 + i * 250;
          g.fillStyle(0x171f2d).fillRect(x, 283, 205, 88);
          g.fillStyle(0x51334c).fillTriangle(x - 8, 289, x + 102, 254, x + 213, 289);
          for (let k = 0; k < 7; k++) g.fillStyle(k % 2 ? 0xd888a6 : 0x794962).fillRect(x + k * 29, 284, 29, 12);
          g.fillStyle(0x65514d).fillRect(x + 8, 335, 187, 12);
          g.fillStyle(accent, .7).fillEllipse(x + 100, 244, 12, 18);
        }
        break;
      case 'subway':
        g.fillStyle(0x18232e).fillRoundedRect(b + 25, 270, 1010, 102, 12);
        g.fillStyle(0x556778).fillRoundedRect(b + 35, 280, 990, 85, 8);
        g.fillStyle(accent).fillRect(b + 35, 341, 990, 5);
        for (let i = 0; i < 10; i++) {
          g.fillStyle(0x17283b).fillRoundedRect(b + 50 + i * 98, 290, 73, 36, 4);
          g.fillStyle(0xb6d7e4, .25).fillRect(b + 54 + i * 98, 294, 8, 28);
        }
        this.sign(b + 530, 264, 'PLATAFORMA / LINHA 05', level.accent, 12);
        break;
      case 'power':
        for (let i = 0; i < 4; i++) {
          const x = b + 90 + i * 250;
          g.fillStyle(0x3f4558).fillRect(x, 271, 100, 100);
          for (let k = 0; k < 4; k++) g.fillStyle(0x697182).fillRect(x - 5, 267 + k * 13, 110, 5);
          g.fillStyle(accent).fillRect(x + 40, 229, 20, 38);
          g.lineStyle(2, 0xa89ab7).lineBetween(x + 50, 229, x + 120, 202);
          g.fillStyle(0xedc878).fillTriangle(x + 35, 327, x + 65, 327, x + 50, 299);
          g.lineStyle(3, 0x383143).lineBetween(x + 50, 308, x + 45, 316).lineBetween(x + 45, 316, x + 54, 315);
        }
        break;
      case 'rooftops':
        g.fillStyle(0x2b3a4b).fillRect(b, 325, 1060, 48);
        for (let i = 0; i < 3; i++) {
          const x = b + 140 + i * 330;
          g.fillStyle(0x465464).fillRect(x, 275, 115, 92);
          g.lineStyle(3, 0x202c3d);
          for (let k = 0; k < 6; k++) g.lineBetween(x + 8, 287 + k * 12, x + 105, 287 + k * 12);
          g.lineStyle(3, 0x96adbd).lineBetween(x + 150, 230, x + 150, 367).lineBetween(x + 125, 250, x + 175, 250);
        }
        break;
      case 'canal':
        g.fillStyle(0x102d36).fillRect(b, 288, 1060, 83);
        for (let i = 0; i < 26; i++) g.fillStyle(accent, .18).fillRect(b + i * 41, 300 + i % 5 * 12, 27, 2);
        g.lineStyle(5, 0x52696e).lineBetween(b, 325, b + 1060, 325);
        for (let i = 0; i < 18; i++) g.lineStyle(4, 0x3b555e).lineBetween(b + i * 64, 325, b + i * 64, 372);
        g.fillStyle(0x334d56).fillRect(b + 420, 242, 230, 130);
        g.fillStyle(0x1c333d).fillRect(b + 438, 260, 194, 111);
        this.sign(b + 535, 285, 'COMPORTA 08', level.accent, 16);
        break;
      case 'rail':
        g.fillStyle(0x3d3537).fillRect(b, 276, 1060, 93);
        for (let i = 0; i < 3; i++) {
          const x = b + 30 + i * 350;
          g.fillStyle(0x76564b).fillRect(x, 265, 310, 81);
          g.fillStyle(0x261f2a).fillRect(x - 3, 259, 316, 7);
          g.lineStyle(2, 0x4d3d3c);
          for (let k = 0; k < 9; k++) g.lineBetween(x + 10 + k * 35, 270, x + 10 + k * 35, 341);
          g.fillStyle(0x151b27).fillCircle(x + 40, 353, 16).fillCircle(x + 270, 353, 16);
          this.sign(x + 150, 302, `ND / 0${i + 1}`, '#e0b9a0', 14);
        }
        break;
      case 'citadel':
        g.fillStyle(0x3e3a4b).fillRect(b, 239, 1060, 133);
        for (let i = 0; i < 8; i++) {
          const x = b + i * 145;
          g.fillStyle(0x625568).fillRect(x, 211, 45, 161);
          g.fillStyle(accent).fillRect(x + 5, 207, 35, 5);
        }
        g.fillStyle(0x161f2d).fillRoundedRect(b + 410, 248, 225, 125, 18);
        g.lineStyle(3, accent, .65).strokeRoundedRect(b + 416, 253, 213, 118, 14);
        g.fillStyle(accent).fillTriangle(b + 490, 283, b + 523, 313, b + 556, 283);
        this.sign(b + 523, 339, 'O ÚLTIMO PORTÃO', level.accent, 12);
        break;
    }
  }
  private sign(x: number, y: number, text: string, color: string, size: number, rotation = 0) {
    const label = this.scene.add.text(x, y, text, { fontFamily: 'monospace', fontSize: size, color, fontStyle: 'bold', letterSpacing: size > 15 ? 3 : 1 }).setOrigin(.5).setDepth(-90).setRotation(rotation);
    this.objects.push(label);
  }
}
