import { describe, expect, it } from 'vitest';
import { LEVELS } from '../game/config/level';
import { ProgressSystem, PROGRESS_KEY } from '../game/systems/ProgressSystem';

function memoryStorage(initial: Record<string, string> = {}) {
  const entries = new Map(Object.entries(initial));
  return { getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => { entries.set(key, value); } };
}

describe('local campaign progress', () => {
  it('starts with only the first stage unlocked and advances through all ten stages without exceeding the last', () => {
    const progress = new ProgressSystem(memoryStorage());
    expect(progress.data.unlocked).toBe(0);
    progress.completeLevel(2, 9999);
    expect(progress.data.unlocked).toBe(0);
    progress.completeLevel(0, 200);
    expect(progress.data.unlocked).toBe(1);
    for (let i = 1; i < LEVELS.length; i++) progress.completeLevel(i, (i + 1) * 200);
    progress.completeLevel(9, 100);
    expect(progress.data.unlocked).toBe(9);
    expect(progress.data.levelBest).toEqual(Array.from({ length: 10 }, (_, i) => (i + 1) * 200));
    expect(progress.data.best).toBe(2000);
    expect(new ProgressSystem(memoryStorage({ [PROGRESS_KEY]: JSON.stringify(progress.data) })).data).toEqual(progress.data);
  });
  it('persists records, unlocks and mute preferences across instances without lowering records', () => {
    const storage = memoryStorage();
    const progress = new ProgressSystem(storage);
    progress.completeLevel(0, 900); progress.completeLevel(0, 100); progress.setMuted(true);
    const restored = new ProgressSystem(storage);
    expect(restored.data).toEqual({ version: 2, unlocked: 1, best: 900, levelBest: [900, ...Array(9).fill(0)], muted: true });
    const copy = restored.data; copy.levelBest[0] = 1; copy.unlocked = 0;
    expect(restored.data.best).toBe(900);
    expect(restored.data.levelBest[0]).toBe(900);
    expect(restored.data.unlocked).toBe(1);
  });
  it('extends old saves and unlocks stage four only when the old final stage was completed', () => {
    for (const completed of [false, true]) {
      const old = { version: 2, unlocked: 2, best: 3000, levelBest: [2000, 2500, completed ? 3000 : 0], muted: true };
      const storage = memoryStorage({ [PROGRESS_KEY]: JSON.stringify(old) });
      const progress = new ProgressSystem(storage);
      expect(progress.data.unlocked).toBe(completed ? 3 : 2);
      expect(progress.data.levelBest).toEqual([...old.levelBest, ...Array(7).fill(0)]);
      expect(progress.data.best).toBe(3000);
      expect(progress.data.muted).toBe(true);
      progress.persist();
      expect(new ProgressSystem(storage).data).toEqual(progress.data);
    }
  });
  it('records a game-over score without unlocking a stage', () => {
    const storage = memoryStorage();
    const progress = new ProgressSystem(storage);
    progress.recordScore(750); progress.recordScore(100);
    expect(new ProgressSystem(storage).data).toEqual({ version: 2, unlocked: 0, best: 750, levelBest: Array(10).fill(0), muted: false });
  });
  it('migrates the original phase-one best score and keeps the larger record', () => {
    const storage = memoryStorage({ 'neon-district.best': '2800' });
    const progress = new ProgressSystem(storage);
    expect(progress.data.best).toBe(2800);
    progress.completeLevel(0, 1000);
    expect(new ProgressSystem(storage).data.best).toBe(2800);
    progress.completeLevel(0, 3000);
    expect(new ProgressSystem(storage).data.best).toBe(3000);
  });
  it('handles malformed, missing and unsupported save formats', () => {
    for (const raw of ['{', 'null', '[]', '42', '{"version":99,"unlocked":2}']) {
      expect(new ProgressSystem(memoryStorage({ [PROGRESS_KEY]: raw })).data)
        .toEqual({ version: 2, unlocked: 0, best: 0, levelBest: Array(10).fill(0), muted: false });
    }
  });
  it('sanitizes modified values, array length and non-boolean preferences', () => {
    const storage = memoryStorage({ [PROGRESS_KEY]: JSON.stringify({ version: 2, unlocked: 999, best: -2, levelBest: [123.8, -8, '999', 9000, 0, 0, 0, 0, 0, 0, 99999], muted: 'false' }) });
    expect(new ProgressSystem(storage).data).toEqual({ version: 2, unlocked: 9, best: 9000, levelBest: [123, 0, 0, 9000, ...Array(6).fill(0)], muted: false });
    const wrongTypes = memoryStorage({ [PROGRESS_KEY]: JSON.stringify({ version: 2, unlocked: '2', best: '900', levelBest: {}, muted: false }) });
    expect(new ProgressSystem(wrongTypes).data.unlocked).toBe(0);
    expect(new ProgressSystem(wrongTypes).data.levelBest).toEqual(Array(10).fill(0));
  });
  it('remains playable if reads and writes are denied', () => {
    const progress = new ProgressSystem({ getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('quota'); } });
    expect(() => { progress.completeLevel(0, 123); progress.setMuted(true); progress.persist(); }).not.toThrow();
    expect(progress.data.unlocked).toBe(1);
    expect(progress.data.muted).toBe(true);
  });
  it('ignores invalid stage indices and sanitizes score inputs', () => {
    const progress = new ProgressSystem(memoryStorage());
    for (const index of [-1, 0.5, 10, NaN]) progress.completeLevel(index, 100);
    expect(progress.data.unlocked).toBe(0);
    progress.completeLevel(0, Infinity);
    expect(progress.data.levelBest[0]).toBe(0);
    progress.completeLevel(0, 13.9);
    expect(progress.data.levelBest[0]).toBe(13);
  });
});
