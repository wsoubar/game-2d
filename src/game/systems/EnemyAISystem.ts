import type { Enemy } from '../entities/Enemy';
import type { Player } from '../entities/Player';
import { canAttack } from './CombatSystem';
/** Movement stays on the ground plane. Facing locks at windup so attacks can be dodged. */
export function updateEnemyAI(enemy: Enemy, player: Player, crowd: Enemy[], now: number, dt: number) {
  const stats = enemy.stats;
  if (enemy.kind === 'warden' && enemy.hp <= enemy.maxHp / 2) enemy.enraged = true;
  if (enemy.state === 'hurt' && now >= enemy.hurtUntil) enemy.state = 'idle';
  if (enemy.state === 'attack' || enemy.state === 'hurt') return;
  const dx = player.x - enemy.x, dy = player.y - enemy.y;
  enemy.facing = dx >= 0 ? 1 : -1;
  const speed = stats.speed * (enemy.enraged ? 1.28 : 1);
  const cooldown = stats.cooldown * (enemy.enraged ? .72 : 1);
  if (Math.abs(dx) < stats.range && Math.abs(dy) < 25) {
    enemy.state = 'idle';
    // Avoid every regular enemy starting a strike in the same instant.
    const attackers = crowd.filter(other => other !== enemy && other.hp > 0 && other.state === 'attack').length;
    if (canAttack(now, enemy.lastAttack, cooldown) && (enemy.kind === 'warden' || attackers < 2)) {
      enemy.state = 'attack'; enemy.attackAt = now; enemy.lastAttack = now; enemy.attackResolved = false;
      enemy.attackFacing = enemy.facing;
      enemy.telegraphX = enemy.x; enemy.telegraphY = enemy.y;
      enemy.attackCount++;
      enemy.attackStyle = enemy.kind === 'warden' ? (enemy.attackCount % 2 ? 'sweep' : 'charge') : 'melee';
    } else if (Math.abs(dx) < 35) enemy.x -= enemy.facing * speed * .3 * dt;
  } else {
    enemy.state = 'walk';
    // Runners use offset approach lanes and lunge at the end of their windup.
    const flank = enemy.kind === 'runner' && Math.abs(dx) > 130 ? -player.facing * 65 : 0;
    const targetX = player.x + flank;
    if (Math.abs(dx) > stats.range - 15) enemy.x += Math.sign(targetX - enemy.x) * speed * dt;
    const laneOffset = Math.abs(dx) > 160 ? (enemy.slot % 3 - 1) * 24 : 0;
    if (Math.abs(dy + laneOffset) > 9) enemy.y += Math.sign(dy + laneOffset) * speed * .65 * dt;
  }
  // Gentle separation keeps silhouettes legible without introducing physics bodies.
  for (const other of crowd) {
    if (other === enemy || other.hp <= 0 || other.state === 'attack') continue;
    const sx = enemy.x - other.x, sy = enemy.y - other.y;
    if (Math.abs(sx) < 34 && Math.abs(sy) < 20) {
      enemy.y += (sy === 0 ? enemy.slot % 2 ? 1 : -1 : Math.sign(sy)) * 22 * dt;
    }
  }
}
export function enemyWindup(enemy: Enemy) { return enemy.stats.windup * (enemy.enraged ? .8 : 1); }
