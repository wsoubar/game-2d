import type { Fighter } from '../entities/Fighter';

export interface FighterAppearance {
  attack: 'jab' | 'hook' | 'finisher' | 'special' | 'sweep' | 'charge';
  windup: number;
  recovery: number;
}
type Point = [number, number];
const INK = 0x101724;

/** Purely visual poses: all positions remain relative to the gameplay foot anchor. */
export function drawFighter(f: Fighter, now: number) {
  const g = f.graphics;
  const dead = f.hp <= 0;
  const fall = dead ? Math.min(1, Math.max(0, (now - f.deadAt) / 340)) : 0;
  g.clear().setDepth(f.y).setVisible(!dead || now - f.deadAt <= 500);
  if (!g.visible) return;
  g.setAlpha(dead ? Math.max(0, 1 - Math.max(0, now - f.deadAt - 260) / 240)
    : now < f.invulnerableUntil && Math.floor(now / 65) % 2 ? .45 : 1);
  const boss = f.silhouette === 'boss', runner = f.silhouette === 'runner';
  const scale = boss ? 1.28 : f.heavy ? 1.1 : 1;
  const width = boss ? 21 : f.heavy ? 20 : runner ? 11 : 14;
  const walking = f.state === 'walk';
  const stride = walking ? Math.sin(now / (runner ? 65 : 90)) : 0;
  const bob = walking ? Math.abs(stride) * 2 : Math.sin(now / 280) * .7;
  const attacking = f.state === 'attack';
  const elapsed = Math.max(0, now - f.attackAt);
  const { attack, windup, recovery } = f.appearance;
  const prep = attacking && elapsed < windup ? Math.min(1, elapsed / windup) : 0;
  const release = attacking && elapsed >= windup
    ? Math.max(0, 1 - (elapsed - windup) / recovery) : 0;
  const impact = Math.sin(Math.min(1, release * 2) * Math.PI / 2);
  const hurt = f.state === 'hurt' ? Math.min(1, Math.max(0, (f.hurtUntil - now) / 210)) : 0;
  const lean = fall * -1.48 + hurt * -.18 + (runner ? .07 : 0)
    + (attack === 'charge' ? release * .32 : release * .1) - prep * .06;
  const color = now < f.hurtUntil && Math.floor(now / 45) % 2 === 0 ? 0xf5f5ed : f.color;
  const shade = darken(color, .55), light = lighten(color, .3);
  const skin = boss ? 0xbb8c77 : f.player ? 0xdeab89 : 0xc7957d;
  const pants = runner ? 0x243b52 : boss ? 0x302d3c : 0x263044;
  g.fillStyle(0x050b16, .35).fillEllipse(f.x, f.y + 3, (width * 2 + 24) * scale, 12);
  const point = ([x, y]: Point): Point => {
    const py = y + 39;
    return [f.x + f.facing * scale * (x * Math.cos(lean) - py * Math.sin(lean)),
      f.y + scale * (x * Math.sin(lean) + py * Math.cos(lean) - 39 + fall * 29) - bob * (1 - fall)];
  };
  const shape = (points: Point[], fill: number, outline = true) => {
    const vertices = points.map(p => { const [x, y] = point(p); return { x, y }; });
    g.fillStyle(fill).fillPoints(vertices, true);
    if (outline) g.lineStyle(1.8, INK, 1).strokePoints(vertices, true);
  };
  const oval = (x: number, y: number, rx: number, ry: number, fill: number, outline = true) => {
    shape(Array.from({ length: 16 }, (_, i): Point => {
      const a = i * Math.PI / 8; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry];
    }), fill, outline);
  };
  const limb = (a: Point, joint: Point, end: Point, thickness: number, fill: number) => {
    const segment = (from: Point, to: Point) => {
      const [x1, y1] = point(from), [x2, y2] = point(to);
      g.lineStyle((thickness + 3) * scale, INK, 1).lineBetween(x1, y1, x2, y2);
      g.lineStyle(thickness * scale, fill, 1).lineBetween(x1, y1, x2, y2);
    };
    segment(a, joint); oval(...joint, thickness / 2, thickness / 2, fill, false);
    segment(joint, end); oval(...end, thickness / 2, thickness / 2, fill);
  };
  const leg = (side: number) => {
    const step = stride * side;
    const hip: Point = [side * 7, -29];
    const knee: Point = [side * 8 + step * 6, -17 - Math.max(0, step) * 3];
    const foot: Point = [side * 9 + step * 11, -4 - Math.max(0, -step) * 5];
    limb(hip, knee, foot, f.heavy ? 12 : 9, pants);
    shape([[foot[0] - 6, foot[1] - 3], [foot[0] + 6, foot[1] - 3], [foot[0] + 11, foot[1] + 1], [foot[0] + 10, foot[1] + 5], [foot[0] - 6, foot[1] + 5]], 0x141e2c);
    shape([[foot[0] - 5, foot[1] + 2], [foot[0] + 10, foot[1] + 2], [foot[0] + 10, foot[1] + 4], [foot[0] - 5, foot[1] + 4]], 0x718090, false);
    oval(knee[0], knee[1], 4, 3, 0x3c495d, false);
  };
  // Back limbs precede the torso so overlaps read as articulated anatomy.
  leg(-1);
  const special = attack === 'special' && attacking;
  limb([-width + 3, -55], [-width - 9 - stride * 3, -40],
    special ? [-width - 25 * impact, -54] : [-width - 6, -31 - prep * 8], 9, shade);
  oval(-width - 6 - (special ? 20 * impact : 0), special ? -54 : -30 - prep * 8, 5, 6, skin);
  leg(1);
  shape([[-width, -61], [width - 3, -61], [width + 2, -48], [width - 3, -28], [-width + 3, -28], [-width - 2, -48]], color);
  shape([[-width + 2, -55], [-width + 8, -58], [-width + 7, -33], [-width + 3, -31]], light, false);
  shape([[width - 6, -56], [width, -48], [width - 4, -29], [2, -29]], shade, false);
  shape([[-width + 2, -31], [width - 2, -31], [width - 2, -27], [-width + 3, -27]], 0x171f2d);
  shape([[-2, -31], [3, -31], [3, -27], [-2, -27]], boss ? 0xffd688 : 0x9aabb7, false);
  if (f.player || f.heavy) {
    shape([[-6, -60], [5, -60], [3, -34], [-4, -34]], f.player ? 0xe9e4ca : 0x242b3b);
    shape([[-width + 3, -61], [-6, -62], [-2, -51], [-8, -54]], light);
    shape([[5, -62], [width - 3, -60], [8, -51], [2, -53]], shade);
    shape([[6, -43], [width - 3, -43], [width - 3, -38], [6, -38]], shade);
  } else {
    shape([[-7, -59], [5, -59], [2, -53], [-3, -53]], shade, false);
    shape([[-4, -45], [4, -45], [4, -42], [-4, -42]], light, false);
  }
  oval(0, -63, 6, 6, skin);
  oval(0, -74, runner ? 11 : 12, 14, skin);
  oval(-9, -74, 3, 4, skin);
  shape([[-10, -81], [-9, -87], [-4, -91], [2, -88], [8, -89], [12, -82], [8, -78], [4, -82], [-5, -80], [-9, -72]], runner ? shade : 0x263044);
  if (runner) {
    shape([[-12, -78], [-12, -87], [0, -93], [12, -86], [13, -76], [7, -80], [0, -85], [-7, -80]], color);
    shape([[-9, -72], [11, -73], [9, -63], [-5, -63]], 0x263b4b);
    shape([[-6, -78], [9, -78], [9, -75], [-6, -75]], 0xb4f5fa, false);
  } else {
    shape([[1, -79], [8, -80], [8, -78], [1, -77]], INK, false);
    oval(6, -75, 1.6, 2, INK, false);
    shape([[9, -74], [14, -70], [8, -69]], skin);
    shape([[2, -67], [8, -67], [7, -65], [2, -65]], 0x7e504e, false);
    if (f.player) shape([[-11, -81], [10, -82], [11, -79], [-11, -78]], color, false);
    else if (!boss) shape([[-8, -68], [-3, -64], [6, -63], [9, -68], [5, -66], [-2, -67]], 0x493539, false);
  }
  if (boss) {
    shape([[-13, -86], [-15, -97], [-7, -92], [0, -101], [6, -92], [14, -97], [12, -85]], 0xf3c779);
    oval(0, -89, 2.5, 3, f.hp <= f.maxHp / 2 ? 0xff766b : 0x91dce6);
    shape([[-width - 3, -62], [-9, -63], [-8, -54], [-width - 3, -52]], 0x626273);
    shape([[9, -63], [width + 3, -62], [width + 4, -52], [10, -54]], 0x626273);
    shape([[-5, -54], [5, -54], [7, -42], [0, -36], [-7, -42]], 0xe2b56d);
  }
  let elbow: Point = [width + 8 - prep * 6, -44 - prep * 3];
  let fist: Point = [width + 5 - prep * 12, -54 - prep * 4];
  if (release > 0) {
    const reach = attack === 'finisher' || attack === 'sweep' ? 40 : 29;
    elbow = [width + 5 + impact * 13, -48 - impact * 6];
    fist = [width + 5 + impact * reach, -54 + (attack === 'hook' ? -12 * impact : attack === 'finisher' ? -18 * impact : 0)];
    if (attack === 'charge') { elbow = [width + 6, -48]; fist = [width + 13, -57]; }
  }
  limb([width - 2, -55], elbow, fist, f.heavy ? 12 : 9, color);
  oval(fist[0], fist[1], f.heavy ? 7 : 6, 6, runner || boss ? shade : skin);
  if (!runner && !boss) {
    shape([[fist[0] - 7, fist[1] + 1], [fist[0] + 4, fist[1] + 1], [fist[0] + 4, fist[1] + 4], [fist[0] - 6, fist[1] + 4]], f.player ? shade : 0xdedacb, false);
  }
  if (attacking && !f.player) g.lineStyle(2, 0xf79372, .8).strokeEllipse(f.x, f.y + 2, 52, 14);
  if (f.hp < f.maxHp && !f.player && !dead) {
    const barY = f.y - (boss ? 141 : 107);
    g.fillStyle(INK).fillRoundedRect(f.x - 22, barY, 44, 5, 2);
    g.fillStyle(f.color).fillRoundedRect(f.x - 21, barY + 1, 42 * f.hp / f.maxHp, 3, 1);
  }
}
function darken(color: number, factor: number) {
  return ((Math.round((color >> 16 & 255) * factor) << 16)
    | (Math.round((color >> 8 & 255) * factor) << 8) | Math.round((color & 255) * factor));
}
function lighten(color: number, amount: number) {
  return ((Math.round((color >> 16 & 255) * (1 - amount) + 255 * amount) << 16)
    | (Math.round((color >> 8 & 255) * (1 - amount) + 255 * amount) << 8)
    | Math.round((color & 255) * (1 - amount) + 255 * amount));
}
