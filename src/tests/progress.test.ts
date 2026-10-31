import { describe, expect, it } from 'vitest';
import { ProgressSystem, PROGRESS_KEY } from '../game/systems/ProgressSystem';

function memoryStorage(initial: Record<string, string> = {}) {
  const entries = new Map(Object.entries(initial));
  return { getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => { entries.set(key, value); } };
}

describe('local campaign progress', () => {
  it('starts with only the first stage unlocked and advances without exceeding stage three', () => {
    const progress = new ProgressSystem(memoryStorage());
    expect(progress.data.unlocked).toBe(0);
    progress.completeLevel(2, 9999);
    expect(progress.data.unlocked).toBe(0);
    progress.completeLevel(0, 200);
    expect(progress.data.unlocked).toBe(1);
    progress.completeLevel(1, 400); progress.completeLevel(2, 800);
    expect(progress.data.unlocked).toBe(2);
    expect(progress.data.levelBest).toEqual([200, 400, 800]);
    expect(progress.data.best).toBe(800);
  });
  it('persists records, unlocks and mute preferences across instances without lowering records', () => {
    const storage = memoryStorage();
    const progress = new ProgressSystem(storage);
    progress.completeLevel(0, 900); progress.completeLevel(0, 100); progress.setMuted(true);
    const restored = new ProgressSystem(storage);
    expect(restored.data).toEqual({ version: 2, unlocked: 1, best: 900, levelBest: [900, 0, 0], muted: true });
    const copy = restored.data; copy.levelBest[0] = 1; copy.unlocked = 0;
    expect(restored.data.best).toBe(900);
    expect(restored.data.levelBest[0]).toBe(900);
    expect(restored.data.unlocked).toBe(1);
  });
  it('records a game-over score without unlocking a stage', () => {
    const storage = memoryStorage();
    const progress = new ProgressSystem(storage);
    progress.recordScore(750); progress.recordScore(100);
    expect(new ProgressSystem(storage).data).toEqual({ version: 2, unlocked: 0, best: 750, levelBest: [0, 0, 0], muted: false });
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
        .toEqual({ version: 2, unlocked: 0, best: 0, levelBest: [0, 0, 0], muted: false });
    }
  });
  it('sanitizes modified values, array length and non-boolean preferences', () => {
    const storage = memoryStorage({ [PROGRESS_KEY]: JSON.stringify({ version: 2, unlocked: 999, best: -2, levelBest: [123.8, -8, '999', 9000], muted: 'false' }) });
    expect(new ProgressSystem(storage).data).toEqual({ version: 2, unlocked: 2, best: 123, levelBest: [123, 0, 0], muted: false });
    const wrongTypes = memoryStorage({ [PROGRESS_KEY]: JSON.stringify({ version: 2, unlocked: '2', best: '900', levelBest: {}, muted: false }) });
    expect(new ProgressSystem(wrongTypes).data.unlocked).toBe(0);
    expect(new ProgressSystem(wrongTypes).data.levelBest).toEqual([0, 0, 0]);
  });
  it('remains playable if reads and writes are denied', () => {
    const progress = new ProgressSystem({ getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('quota'); } });
    expect(() => { progress.completeLevel(0, 123); progress.setMuted(true); progress.persist(); }).not.toThrow();
    expect(progress.data.unlocked).toBe(1);
    expect(progress.data.muted).toBe(true);
  });
  it('ignores invalid stage indices and sanitizes score inputs', () => {
    const progress = new ProgressSystem(memoryStorage());
    for (const index of [-1, 0.5, 3, NaN]) progress.completeLevel(index, 100);
    expect(progress.data.unlocked).toBe(0);
    progress.completeLevel(0, Infinity);
    expect(progress.data.levelBest[0]).toBe(0);
    progress.completeLevel(0, 13.9);
    expect(progress.data.levelBest[0]).toBe(13);
  });
});
