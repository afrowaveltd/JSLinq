import { describe, it, expect } from 'vitest';
import { JSLinq, ArgumentOutOfRangeError } from '../src/index.js';

// ============================================================
// Phase 9 tests: static generators — empty, range, repeat
// ============================================================

// ---- empty ----

describe('JSLinq.empty', () => {
  it('returns an empty sequence', () => {
    const result = JSLinq.empty<number>().toArray();
    expect(result).toEqual([]);
  });

  it('can be chained', () => {
    const result = JSLinq.empty<number>()
      .select(x => x * 2)
      .toArray();
    expect(result).toEqual([]);
  });

  it('count is zero', () => {
    expect(JSLinq.empty<string>().count()).toBe(0);
  });

  it('any returns false', () => {
    expect(JSLinq.empty().any()).toBe(false);
  });
});

// ---- range ----

describe('JSLinq.range', () => {
  it('generates a range of numbers', () => {
    const result = JSLinq.range(0, 5).toArray();
    expect(result).toEqual([0, 1, 2, 3, 4]);
  });

  it('generates from non-zero start', () => {
    const result = JSLinq.range(5, 3).toArray();
    expect(result).toEqual([5, 6, 7]);
  });

  it('returns empty for count 0', () => {
    expect(JSLinq.range(0, 0).toArray()).toEqual([]);
  });

  it('throws ArgumentOutOfRangeError for negative count', () => {
    expect(() => JSLinq.range(0, -1)).toThrow(ArgumentOutOfRangeError);
  });

  it('is lazy — nothing generated until iterated', () => {
    const query = JSLinq.range(0, 1000000);
    // Not iterated yet — nothing allocated
    const result = query.take(3).toArray();
    expect(result).toEqual([0, 1, 2]);
  });

  it('chains with filters', () => {
    const result = JSLinq.range(1, 10)
      .where(x => x % 2 === 0)
      .select(x => x * 10)
      .toArray();
    expect(result).toEqual([20, 40, 60, 80, 100]);
  });
});

// ---- repeat ----

describe('JSLinq.repeat', () => {
  it('repeats a value N times', () => {
    const result = JSLinq.repeat('x', 3).toArray();
    expect(result).toEqual(['x', 'x', 'x']);
  });

  it('repeats a number', () => {
    const result = JSLinq.repeat(42, 4).toArray();
    expect(result).toEqual([42, 42, 42, 42]);
  });

  it('returns empty for count 0', () => {
    expect(JSLinq.repeat('x', 0).toArray()).toEqual([]);
  });

  it('throws ArgumentOutOfRangeError for negative count', () => {
    expect(() => JSLinq.repeat('x', -1)).toThrow(ArgumentOutOfRangeError);
  });

  it('is lazy', () => {
    const query = JSLinq.repeat('x', 1000000);
    const result = query.take(2).toArray();
    expect(result).toEqual(['x', 'x']);
  });

  it('chains with select and where', () => {
    const result = JSLinq.repeat(5, 4)
      .select(x => x * 2)
      .where(x => x > 5)
      .toArray();
    expect(result).toEqual([10, 10, 10, 10]);
  });
});
