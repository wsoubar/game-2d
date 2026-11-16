import { LEVELS } from '../config/level';

export interface ProgressData {
  version: 2;
  /** Highest unlocked level, zero based. */
  unlocked: number;
  best: number;
  levelBest: number[];
  muted: boolean;
}

export const PROGRESS_KEY = 'neon-district.progress.v2';
type ProgressStorage = Pick<Storage, 'getItem' | 'setItem'>;
const LEVEL_COUNT = LEVELS.length;

function scoreValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(value))) : 0;
}

function defaultProgress(): ProgressData {
  return { version: 2, unlocked: 0, best: 0, levelBest: Array(LEVEL_COUNT).fill(0), muted: false };
}

function browserStorage(): ProgressStorage | undefined {
  try { return typeof localStorage === 'undefined' ? undefined : localStorage; }
  catch { return undefined; }
}

/** All storage failures degrade to in-memory progress without interrupting play. */
export class ProgressSystem {
  private progress = defaultProgress();
  private readonly storage: ProgressStorage | undefined;

  constructor(storage: ProgressStorage | undefined = browserStorage()) {
    this.storage = storage;
    try {
      const raw = storage?.getItem(PROGRESS_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && 'version' in parsed && parsed.version === 2) {
          const value = parsed as Partial<ProgressData>;
          this.progress.unlocked = typeof value.unlocked === 'number' && Number.isFinite(value.unlocked)
            ? Math.max(0, Math.min(LEVEL_COUNT - 1, Math.floor(value.unlocked))) : 0;
          this.progress.levelBest = Array.from({ length: LEVEL_COUNT }, (_, index) =>
            scoreValue(Array.isArray(value.levelBest) ? value.levelBest[index] : 0));
          // A completed three-stage save unlocks the continuation without losing records.
          if (Array.isArray(value.levelBest) && value.levelBest.length === 3
            && this.progress.unlocked === 2 && this.progress.levelBest[2] > 0) this.progress.unlocked = 3;
          this.progress.best = Math.max(scoreValue(value.best), ...this.progress.levelBest);
          this.progress.muted = value.muted === true;
        }
      }
    } catch { /* Malformed or unavailable storage uses safe defaults. */ }
    try {
      const legacy = storage?.getItem('neon-district.best');
      if (legacy !== null && legacy !== undefined && legacy.trim() !== '') {
        this.progress.best = Math.max(this.progress.best, scoreValue(Number(legacy)));
      }
    } catch { /* Legacy storage is optional too. */ }
  }

  get data(): ProgressData {
    return { ...this.progress, levelBest: [...this.progress.levelBest] };
  }

  completeLevel(index: number, score: number): void {
    if (!Number.isInteger(index) || index < 0 || index >= LEVEL_COUNT || index > this.progress.unlocked) return;
    const normalizedScore = scoreValue(score);
    this.progress.unlocked = Math.min(LEVEL_COUNT - 1, Math.max(this.progress.unlocked, index + 1));
    this.progress.levelBest[index] = Math.max(this.progress.levelBest[index], normalizedScore);
    this.progress.best = Math.max(this.progress.best, normalizedScore);
    this.persist();
  }

  /** Records an unfinished run without unlocking or completing its stage. */
  recordScore(score: number): void {
    this.progress.best = Math.max(this.progress.best, scoreValue(score));
    this.persist();
  }

  setMuted(muted: boolean): void {
    this.progress.muted = muted;
    this.persist();
  }

  persist(): void {
    try { this.storage?.setItem(PROGRESS_KEY, JSON.stringify(this.progress)); }
    catch { /* Quota and privacy settings must never prevent a run. */ }
  }
}
