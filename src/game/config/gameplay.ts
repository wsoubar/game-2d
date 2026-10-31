export const PLAYER_MAX_HP = 120;
export const PLAYER_SPEED = 240;
export const PLAYER_ATTACK_DAMAGE = 22;
export const PLAYER_ATTACK_COOLDOWN = 400;
export const PLAYER_ATTACK_WINDUP = 95;
export const PLAYER_ATTACK_ACTIVE = 110;
export const PLAYER_INVULNERABILITY = 750;

export const ENEMY_STATS = {
  brawler: { hp: 44, speed: 110, damage: 10, cooldown: 1100, range: 57, windup: 420, score: 100 },
  bruiser: { hp: 88, speed: 73, damage: 18, cooldown: 1600, range: 65, windup: 650, score: 250 },
  runner: { hp: 36, speed: 162, damage: 8, cooldown: 1250, range: 62, windup: 330, score: 150 },
  warden: { hp: 360, speed: 88, damage: 24, cooldown: 1550, range: 100, windup: 800, score: 1500 },
} as const;

export const MAX_ENERGY = 100;
export const HIT_ENERGY = 5;
export const KILL_ENERGY = 8;

