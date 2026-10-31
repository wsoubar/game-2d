export interface ComboStep {
  index: number;
  damage: number;
  cooldown: number;
  windup: number;
  recovery: number;
  range: number;
  knockback: number;
}

export const COMBO_WINDOW = 1000;
export const COMBO_STEPS: readonly Omit<ComboStep, 'index'>[] = [
  { damage: 22, cooldown: 350, windup: 95, recovery: 190, range: 88, knockback: 220 },
  { damage: 26, cooldown: 370, windup: 100, recovery: 210, range: 94, knockback: 270 },
  { damage: 36, cooldown: 520, windup: 140, recovery: 290, range: 108, knockback: 420 },
];

/** Call next only after the caller accepts an attack, not on every input frame. */
export class ComboSystem {
  index = 0;
  private lastAttack = -Infinity;

  next(now: number): ComboStep {
    if (!Number.isFinite(now)) throw new RangeError('Combo time must be finite.');
    const elapsed = now - this.lastAttack;
    this.index = elapsed >= 0 && elapsed <= COMBO_WINDOW && this.index < COMBO_STEPS.length
      ? this.index + 1 : 1;
    this.lastAttack = now;
    return { ...COMBO_STEPS[this.index - 1], index: this.index };
  }

  reset(): void {
    this.index = 0;
    this.lastAttack = -Infinity;
  }
}

export const SPECIAL_COST = 35;
export const SPECIAL_DAMAGE = 48;
export const SPECIAL_COOLDOWN = 1800;

export function canUseSpecial(energy: number, now: number, lastUse: number): boolean {
  return Number.isFinite(energy) && energy >= SPECIAL_COST && Number.isFinite(now)
    && now - lastUse >= SPECIAL_COOLDOWN;
}

export function spendSpecial(energy: number): number {
  return Number.isFinite(energy) ? Math.max(0, energy - SPECIAL_COST) : 0;
}
