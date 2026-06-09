import { describe, it, expect } from 'vitest';
import { JSLinq, NoElementsError } from '../src/index.js';

// ============================================================
// Phase 5 tests: aggregate, sum, min, max, average
// ============================================================

// ---- aggregate ----

describe('Enumerable.aggregate', () => {
  it('aggregates with seed', () => {
    const result = JSLinq.from([1, 2, 3]).aggregate(0, (acc, x) => acc + x);
    expect(result).toBe(6);
  });

  it('aggregates without seed (uses first element)', () => {
    const result = JSLinq.from([1, 2, 3]).aggregate((acc, x) => acc + x);
    expect(result).toBe(6);
  });

  it('aggregates with seed and result selector', () => {
    const result = JSLinq.from([1, 2, 3]).aggregate(0, (acc, x) => acc + x, r => r * 10);
    expect(result).toBe(60);
  });

  it('works with string concatenation', () => {
    const result = JSLinq.from(['a', 'b', 'c']).aggregate('', (acc, x) => acc + x);
    expect(result).toBe('abc');
  });

  it('uses index parameter', () => {
    const result = JSLinq.from([10, 20, 30]).aggregate(0, (acc, x, i) => acc + x * i);
    // 0 + 10*0 + 20*1 + 30*2 = 0 + 0 + 20 + 60 = 80
    expect(result).toBe(80);
  });

  it('throws NoElementsError without seed on empty sequence', () => {
    expect(() => JSLinq.from([]).aggregate((acc, x) => acc + x)).toThrow(NoElementsError);
  });

  it('returns seed for empty sequence with seed', () => {
    const result = JSLinq.from([] as number[]).aggregate(99, (acc, x) => acc + x);
    expect(result).toBe(99);
  });

  it('single element without seed returns element', () => {
    const result = JSLinq.from([42]).aggregate((acc, x) => acc + x);
    expect(result).toBe(42);
  });
});

// ---- sum ----

describe('Enumerable.sum', () => {
  it('sums numbers', () => {
    expect(JSLinq.from([1, 2, 3, 4]).sum()).toBe(10);
  });

  it('returns 0 for empty sequence', () => {
    expect(JSLinq.from([]).sum()).toBe(0);
  });

  it('sums with selector', () => {
    const items = [{ v: 1 }, { v: 2 }, { v: 3 }];
    expect(JSLinq.from(items).sum(x => x.v)).toBe(6);
  });

  it('uses index in selector', () => {
    expect(JSLinq.from([10, 20]).sum((_, i) => i)).toBe(1); // 0 + 1
  });

  it('works on filtered sequence', () => {
    expect(JSLinq.from([1, 2, 3, 4, 5]).where(x => x > 2).sum()).toBe(12);
  });
});

// ---- min ----

describe('Enumerable.min', () => {
  it('returns minimum value', () => {
    expect(JSLinq.from([5, 2, 8, 1, 9]).min()).toBe(1);
  });

  it('works with single element', () => {
    expect(JSLinq.from([42]).min()).toBe(42);
  });

  it('throws NoElementsError on empty sequence', () => {
    expect(() => JSLinq.from([]).min()).toThrow(NoElementsError);
  });

  it('uses selector', () => {
    const items = [{ v: 5 }, { v: 2 }, { v: 8 }];
    expect(JSLinq.from(items).min(x => x.v)).toBe(2);
  });

  it('works with negative numbers', () => {
    expect(JSLinq.from([-5, -10, -3]).min()).toBe(-10);
  });
});

// ---- max ----

describe('Enumerable.max', () => {
  it('returns maximum value', () => {
    expect(JSLinq.from([5, 2, 8, 1, 9]).max()).toBe(9);
  });

  it('works with single element', () => {
    expect(JSLinq.from([42]).max()).toBe(42);
  });

  it('throws NoElementsError on empty sequence', () => {
    expect(() => JSLinq.from([]).max()).toThrow(NoElementsError);
  });

  it('uses selector', () => {
    const items = [{ v: 5 }, { v: 2 }, { v: 8 }];
    expect(JSLinq.from(items).max(x => x.v)).toBe(8);
  });

  it('works with negative numbers', () => {
    expect(JSLinq.from([-5, -10, -3]).max()).toBe(-3);
  });
});

// ---- average ----

describe('Enumerable.average', () => {
  it('computes average', () => {
    expect(JSLinq.from([1, 2, 3, 4]).average()).toBe(2.5);
  });

  it('works with single element', () => {
    expect(JSLinq.from([42]).average()).toBe(42);
  });

  it('throws NoElementsError on empty sequence', () => {
    expect(() => JSLinq.from([]).average()).toThrow(NoElementsError);
  });

  it('uses selector', () => {
    const items = [{ v: 10 }, { v: 20 }];
    expect(JSLinq.from(items).average(x => x.v)).toBe(15);
  });

  it('works on filtered sequence', () => {
    expect(JSLinq.from([1, 2, 3, 4, 5]).where(x => x > 2).average()).toBe(4); // (3+4+5)/3
  });
});
