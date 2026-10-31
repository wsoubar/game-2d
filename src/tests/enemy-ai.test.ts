import { describe, expect, it } from 'vitest';
import type { Enemy } from '../game/entities/Enemy';
import type { Player } from '../game/entities/Player';
import type { EnemyKind } from '../game/types';
import { ENEMY_STATS } from '../game/config/gameplay';
import { enemyWindup, updateEnemyAI } from '../game/systems/EnemyAISystem';

function enemy(kind: EnemyKind = 'brawler', overrides: Partial<Enemy> = {}): Enemy {
  return {
    kind, stats: ENEMY_STATS[kind], hp: ENEMY_STATS[kind].hp, maxHp: ENEMY_STATS[kind].hp,
    x: 100, y: 450, facing: -1, state: 'idle', lastAttack: -Infinity,
    attackAt: -Infinity, attackResolved: true, hurtUntil: 0,
    enraged: false, attackCount: 0, attackStyle: 'melee', attackFacing: -1,
    telegraphX: 0, telegraphY: 0, slot: 0,
    ...overrides,
  } as unknown as Enemy;
}
function player(overrides: Partial<Player> = {}): Player {
  return { x: 140, y: 450, facing: 1, hp: 120, ...overrides } as unknown as Player;
}

describe('enemy approach and attack decisions', () => {
  it('starts a strike only inside both range and ground-depth limits', () => {
    const ready = enemy();
    updateEnemyAI(ready, player(), [ready], 1000, .04);
    expect(ready.state).toBe('attack');
    expect(ready.attackAt).toBe(1000);
    expect(ready.attackResolved).toBe(false);
    expect(ready.attackStyle).toBe('melee');

    const outsideRange = enemy();
    updateEnemyAI(outsideRange, player({ x: 157 }), [outsideRange], 1000, .04);
    expect(outsideRange.state).toBe('walk');
    const outsideDepth = enemy();
    updateEnemyAI(outsideDepth, player({ y: 475 }), [outsideDepth], 1000, .04);
    expect(outsideDepth.state).toBe('walk');
    const insideDepth = enemy();
    updateEnemyAI(insideDepth, player({ y: 474.99 }), [insideDepth], 1000, .04);
    expect(insideDepth.state).toBe('attack');
  });

  it('locks facing and telegraph coordinates during windup even if the player crosses behind', () => {
    const attacker = enemy();
    updateEnemyAI(attacker, player(), [attacker], 1000, .04);
    expect(attacker.attackFacing).toBe(1);
    const telegraph = [attacker.telegraphX, attacker.telegraphY];
    updateEnemyAI(attacker, player({ x: 50, y: 500 }), [attacker], 1100, .04);
    expect(attacker.state).toBe('attack');
    expect(attacker.facing).toBe(1);
    expect(attacker.attackFacing).toBe(1);
    expect([attacker.telegraphX, attacker.telegraphY]).toEqual(telegraph);
    expect(attacker.attackCount).toBe(1);
  });

  it('limits regular attackers to two and ignores dead attackers when a slot opens', () => {
    const crowd = [enemy(), enemy(), enemy()];
    for (const actor of crowd) updateEnemyAI(actor, player(), crowd, 1000, .04);
    expect(crowd.filter(actor => actor.state === 'attack')).toHaveLength(2);
    expect(crowd[2].state).toBe('idle');
    crowd[0].hp = 0;
    updateEnemyAI(crowd[2], player(), crowd, 1040, .04);
    expect(crowd[2].state).toBe('attack');
  });

  it('keeps hurt enemies stationary until recovery and resumes decisions at the boundary', () => {
    const recovering = enemy('brawler', { state: 'hurt', hurtUntil: 1000 });
    updateEnemyAI(recovering, player(), [recovering], 999, .04);
    expect(recovering.state).toBe('hurt');
    expect(recovering.x).toBe(100);
    updateEnemyAI(recovering, player(), [recovering], 1000, .04);
    expect(recovering.state).toBe('attack');
  });

  it('separates overlapping runners into different lanes without moving committed attackers', () => {
    const first = enemy('runner', { slot: 0, lastAttack: 1000 });
    const second = enemy('runner', { slot: 1, lastAttack: 1000 });
    updateEnemyAI(first, player(), [first, second], 1000, .1);
    expect(first.y).toBeLessThan(450);
    updateEnemyAI(second, player(), [first, second], 1000, .1);
    expect(second.y).toBeGreaterThan(450);
    const committed = enemy('runner', { state: 'attack' });
    updateEnemyAI(committed, player(), [committed, first], 1000, .1);
    expect(committed.y).toBe(450);
  });
});

describe('warden attack patterns and rage', () => {
  it('alternates sweep and charge on accepted attacks, preserving the last pattern during cooldown', () => {
    const boss = enemy('warden');
    updateEnemyAI(boss, player(), [boss], 0, .04);
    expect(boss.attackStyle).toBe('sweep');
    expect(boss.attackCount).toBe(1);
    boss.state = 'idle';
    updateEnemyAI(boss, player(), [boss], boss.stats.cooldown - 1, .04);
    expect(boss.state).toBe('idle');
    expect(boss.attackCount).toBe(1);
    updateEnemyAI(boss, player(), [boss], boss.stats.cooldown, .04);
    expect(boss.attackStyle).toBe('charge');
    boss.state = 'idle';
    updateEnemyAI(boss, player(), [boss], boss.stats.cooldown * 2, .04);
    expect(boss.attackStyle).toBe('sweep');
  });

  it('enters rage at half health and increases approach speed and shortens windup', () => {
    const healthy = enemy('warden');
    const enraged = enemy('warden', { hp: ENEMY_STATS.warden.hp / 2 });
    const distant = player({ x: 600 });
    updateEnemyAI(healthy, distant, [healthy], 1000, .1);
    updateEnemyAI(enraged, distant, [enraged], 1000, .1);
    expect(healthy.enraged).toBe(false);
    expect(enraged.enraged).toBe(true);
    expect(enraged.x - 100).toBeCloseTo((healthy.x - 100) * 1.28);
    expect(enemyWindup(healthy)).toBe(800);
    expect(enemyWindup(enraged)).toBe(640);
  });

  it('uses the shortened rage cooldown and may attack while two regular enemies wind up', () => {
    const boss = enemy('warden', { hp: 180, lastAttack: 0 });
    const crowd = [boss, enemy('brawler', { state: 'attack' }), enemy('bruiser', { state: 'attack' })];
    const rageCooldown = boss.stats.cooldown * .72;
    updateEnemyAI(boss, player(), crowd, rageCooldown - 1, .04);
    expect(boss.state).toBe('idle');
    updateEnemyAI(boss, player(), crowd, rageCooldown, .04);
    expect(boss.state).toBe('attack');
  });
});
