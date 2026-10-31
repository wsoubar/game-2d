import { describe, expect, it } from 'vitest';
import { ComboSystem, COMBO_STEPS, COMBO_WINDOW, SPECIAL_COST, SPECIAL_COOLDOWN, canUseSpecial, spendSpecial } from '../game/systems/ComboSystem';

describe('three-hit combo', () => {
  it('advances through three increasingly strong strikes and loops to the first', () => {
    const combo = new ComboSystem();
    expect(combo.index).toBe(0);
    const first = combo.next(0), second = combo.next(400), third = combo.next(800);
    expect([first.index, second.index, third.index, combo.next(1400).index]).toEqual([1, 2, 3, 1]);
    expect(second.damage).toBeGreaterThan(first.damage);
    expect(third.damage).toBeGreaterThan(second.damage);
    expect(third.knockback).toBeGreaterThan(first.knockback);
  });
  it('keeps the chain at the exact window boundary and expires one millisecond later', () => {
    const combo = new ComboSystem();
    combo.next(0);
    expect(combo.next(COMBO_WINDOW).index).toBe(2);
    expect(combo.next(COMBO_WINDOW * 2 + 1).index).toBe(1);
  });
  it('resets after interruption or a restarted simulation clock', () => {
    const combo = new ComboSystem();
    combo.next(1000); combo.next(1400); combo.reset();
    expect(combo.index).toBe(0);
    expect(combo.next(1800).index).toBe(1);
    expect(combo.next(0).index).toBe(1);
    expect(() => combo.next(NaN)).toThrow(RangeError);
  });
  it('returns copies and leaves enough cooldown for windup and recovery', () => {
    const combo = new ComboSystem();
    combo.next(0).damage = 999;
    expect(COMBO_STEPS[0].damage).toBe(22);
    for (const step of COMBO_STEPS) expect(step.cooldown).toBeGreaterThanOrEqual(step.windup + step.recovery);
  });
});

describe('special attack budget', () => {
  it('requires both energy and the exact cooldown boundary', () => {
    expect(canUseSpecial(SPECIAL_COST, 0, -Infinity)).toBe(true);
    expect(canUseSpecial(SPECIAL_COST - 1, 5000, 0)).toBe(false);
    expect(canUseSpecial(SPECIAL_COST, SPECIAL_COOLDOWN - 1, 0)).toBe(false);
    expect(canUseSpecial(SPECIAL_COST, SPECIAL_COOLDOWN, 0)).toBe(true);
  });
  it('deducts cost without negative or non-finite energy', () => {
    expect(spendSpecial(100)).toBe(100 - SPECIAL_COST);
    expect(spendSpecial(SPECIAL_COST)).toBe(0);
    expect(spendSpecial(10)).toBe(0);
    expect(spendSpecial(NaN)).toBe(0);
    expect(canUseSpecial(Infinity, 2000, 0)).toBe(false);
  });
});
