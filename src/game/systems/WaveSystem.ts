/** Progression stays separate from spawning and rendering. A cleared gate must
 * explicitly call advance(), so defeating a wave never teleports the player. */
export class WaveSystem {
  private readonly waves: readonly number[];
  private currentIndex = 0;
  private enemiesRemaining = 0;
  private hasStarted = false;

  constructor(waves: readonly number[]) {
    if (waves.some((count) => !Number.isInteger(count) || count <= 0)) {
      throw new RangeError('Wave sizes must be positive integers.');
    }
    this.waves = [...waves];
  }

  get index(): number { return this.currentIndex; }
  get remaining(): number { return this.enemiesRemaining; }
  get started(): boolean { return this.hasStarted; }
  get cleared(): boolean { return this.hasStarted && this.enemiesRemaining === 0; }
  get finished(): boolean {
    return this.cleared && (this.waves.length === 0 || this.currentIndex === this.waves.length - 1);
  }

  start(): void {
    if (this.hasStarted) return;
    this.hasStarted = true;
    this.enemiesRemaining = this.waves[0] ?? 0;
  }

  enemyDefeated(): void {
    if (!this.hasStarted || this.enemiesRemaining === 0) return;
    this.enemiesRemaining -= 1;
  }

  advance(): boolean {
    if (!this.cleared || this.finished) return false;
    this.currentIndex += 1;
    this.enemiesRemaining = this.waves[this.currentIndex]!;
    return true;
  }
}
