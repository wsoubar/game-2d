import { describe, expect, it } from 'vitest';
import { rectsOverlap } from '../game/utils/collision';

describe('rectangle overlap', () => {
  const body = { x: 10, y: 10, width: 20, height: 30 };
  it('detects intersection and full containment symmetrically', () => {
    const attack = { x: 20, y: 20, width: 40, height: 20 };
    expect(rectsOverlap(body, attack)).toBe(true);
    expect(rectsOverlap(attack, body)).toBe(true);
    expect(rectsOverlap(body, { x: 15, y: 15, width: 2, height: 2 })).toBe(true);
  });
  it('excludes touching edges, separated lanes and empty rectangles', () => {
    expect(rectsOverlap(body, { x: 30, y: 10, width: 5, height: 5 })).toBe(false);
    expect(rectsOverlap(body, { x: 10, y: 40, width: 5, height: 5 })).toBe(false);
    expect(rectsOverlap(body, { x: 10, y: 10, width: 0, height: 5 })).toBe(false);
  });
});
