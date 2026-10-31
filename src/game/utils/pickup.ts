export type ItemKind = 'heal' | 'score';
export function pickupReward(kind: ItemKind, hp: number, maxHp: number) {
  return { hp: kind === 'heal' ? Math.min(maxHp, hp + 28) : hp, score: kind === 'score' ? 250 : 0 };
}
