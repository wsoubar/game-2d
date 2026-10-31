import type { MeleeAttacker, Point } from '../types';

/** Time values use the same monotonically increasing gameplay clock. */
export function canAttack(now: number, lastAttack: number, cooldown: number): boolean {
  return now - lastAttack >= Math.max(0, cooldown);
}

/** Armor is flat mitigation. Damage and mitigation can never become healing. */
export function calculateDamage(base: number, armor = 0): number {
  return Math.max(0, base - Math.max(0, armor));
}

export function isInvulnerable(now: number, until: number): boolean {
  return now < until;
}

/** Ground positions determine depth; targets behind the attacker cannot be hit. */
export function inMeleeRange(
  attacker: MeleeAttacker,
  target: Point,
  range = 85,
  depth = 30,
): boolean {
  const forwardDistance = (target.x - attacker.x) * attacker.facing;
  return forwardDistance >= 0
    && forwardDistance <= range
    && Math.abs(target.y - attacker.y) <= depth;
}
