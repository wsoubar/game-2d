import { describe, expect, it } from 'vitest';
import { calculateDamage, canAttack, inMeleeRange, isInvulnerable } from '../game/systems/CombatSystem';

describe('combat timing', () => {
  it('blocks a repeated attack until the exact cooldown boundary', () => {
    expect(canAttack(1399, 1000, 400)).toBe(false);
    expect(canAttack(1400, 1000, 400)).toBe(true);
    expect(canAttack(1401, 1000, 400)).toBe(true);
  });
  it('allows the initial attack with a negative infinite timestamp', () => {
    expect(canAttack(0, -Infinity, 400)).toBe(true);
  });
  it('expires invulnerability at its exact end time', () => {
    expect(isInvulnerable(749, 750)).toBe(true);
    expect(isInvulnerable(750, 750)).toBe(false);
  });
});

describe('damage', () => {
  it('applies flat mitigation', () => expect(calculateDamage(22, 5)).toBe(17));
  it('never heals or amplifies damage through invalid negative values', () => {
    expect(calculateDamage(22, 50)).toBe(0);
    expect(calculateDamage(-10)).toBe(0);
    expect(calculateDamage(22, -5)).toBe(22);
  });
});

describe('melee hit detection', () => {
  const right = { x: 100, y: 300, facing: 1 as const };
  it('includes range and lane boundaries', () => {
    expect(inMeleeRange(right, { x: 185, y: 330 })).toBe(true);
    expect(inMeleeRange(right, { x: 185.01, y: 300 })).toBe(false);
    expect(inMeleeRange(right, { x: 140, y: 330.01 })).toBe(false);
  });
  it('rejects enemies behind the attacker', () => {
    expect(inMeleeRange(right, { x: 99, y: 300 })).toBe(false);
    expect(inMeleeRange({ ...right, facing: -1 }, { x: 15, y: 270 })).toBe(true);
    expect(inMeleeRange({ ...right, facing: -1 }, { x: 101, y: 300 })).toBe(false);
  });
});
