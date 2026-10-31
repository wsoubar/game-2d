import { describe, expect, it } from 'vitest';
import { WaveSystem } from '../game/systems/WaveSystem';

describe('wave progression', () => {
  it('cannot progress or count kills before starting', () => {
    const waves = new WaveSystem([2, 3]);
    expect(waves.finished).toBe(false);
    expect(waves.advance()).toBe(false);
    waves.enemyDefeated();
    waves.start();
    expect(waves.remaining).toBe(2);
    waves.start();
    expect(waves.remaining).toBe(2);
  });
  it('holds a gate until every enemy dies and requires explicit advance', () => {
    const waves = new WaveSystem([2, 1]);
    waves.start();
    waves.enemyDefeated();
    expect(waves.advance()).toBe(false);
    waves.enemyDefeated();
    expect(waves.cleared).toBe(true);
    expect(waves.index).toBe(0);
    expect(waves.finished).toBe(false);
    expect(waves.advance()).toBe(true);
    expect(waves.index).toBe(1);
    expect(waves.remaining).toBe(1);
    waves.enemyDefeated();
    expect(waves.finished).toBe(true);
    expect(waves.advance()).toBe(false);
    waves.enemyDefeated();
    expect(waves.remaining).toBe(0);
  });
  it('does not reset a partially completed wave on a second start', () => {
    const waves = new WaveSystem([3]);
    waves.start();
    waves.enemyDefeated();
    waves.start();
    expect(waves.remaining).toBe(2);
  });
  it('finishes an empty stage only after start', () => {
    const waves = new WaveSystem([]);
    expect(waves.finished).toBe(false);
    waves.start();
    expect(waves.finished).toBe(true);
  });
  it('rejects invalid wave counts and snapshots the supplied configuration', () => {
    for (const count of [-1, 0, 1.5, NaN]) {
      expect(() => new WaveSystem([count])).toThrow(RangeError);
    }
    const config = [2];
    const waves = new WaveSystem(config);
    config[0] = 100;
    waves.start();
    expect(waves.remaining).toBe(2);
  });
});
