import { describe, it, expect } from 'vitest';
import { LEVELS, WAVES } from '../game/config/level';
import { ENEMY_STATS } from '../game/config/gameplay';
import { pickupReward } from '../game/utils/pickup';
import { WaveSystem } from '../game/systems/WaveSystem';

describe('campaign configuration', () => {
  it('preserves the original stage and provides ten complete stages', () => {
    expect(LEVELS).toHaveLength(10);
    expect(LEVELS[0].waves).toBe(WAVES);
    expect(new Set(LEVELS.map(level => level.id)).size).toBe(10);
    expect(new Set(LEVELS.map(level => level.theme)).size).toBe(10);
    for (const level of LEVELS) {
      expect(level.waves).toHaveLength(3);
      const waves = new WaveSystem(level.waves.map(wave => wave.enemies.length));
      waves.start();
      level.waves.forEach((wave, i) => {
        for (const kind of wave.enemies) {
          expect(ENEMY_STATS[kind].hp).toBeGreaterThan(0);
          waves.enemyDefeated();
        }
        expect(waves.finished).toBe(i === level.waves.length - 1);
        if (!waves.finished) expect(waves.advance()).toBe(true);
      });
    }
  });
  it('keeps the original boss encounter and adds the final confrontation in stage ten', () => {
    const encounters = LEVELS.flatMap((level, stage) => level.waves.flatMap((wave, arena) => wave.enemies.filter(kind => kind === 'warden').map(() => [stage, arena])));
    expect(encounters).toEqual([[2, 2], [9, 2]]);
    expect(new Set(LEVELS.flatMap(level => level.waves.flatMap(wave => wave.enemies))).size).toBe(4);
  });
});

describe('pickup rewards', () => {
  it('restores health without going beyond the maximum', () => {
    expect(pickupReward('heal', 60, 120)).toEqual({ hp: 88, score: 0 });
    expect(pickupReward('heal', 115, 120)).toEqual({ hp: 120, score: 0 });
  });
  it('awards score without changing health', () => {
    expect(pickupReward('score', 75, 120)).toEqual({ hp: 75, score: 250 });
  });
});
