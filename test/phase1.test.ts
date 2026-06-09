import { describe, it, expect } from 'vitest';
import { JSLinq, Enumerable, ArgumentNullError } from '../src/index.js';

// ============================================================
// Phase 1 tests: JSLinq.from, Enumerable, toArray, where, select
// ============================================================

describe('JSLinq.from', () => {
  it('wraps an array into an Enumerable', () => {
    const result = JSLinq.from([1, 2, 3]);
    expect(result).toBeInstanceOf(Enumerable);
  });

  it('wraps a Set into an Enumerable', () => {
    const result = JSLinq.from(new Set(['a', 'b']));
    expect(result).toBeInstanceOf(Enumerable);
  });

  it('wraps a Map into an Enumerable', () => {
    const result = JSLinq.from(new Map([['k', 'v']]));
    expect(result).toBeInstanceOf(Enumerable);
  });

  it('throws ArgumentNullError when source is null', () => {
    expect(() => JSLinq.from(null as any)).toThrow(ArgumentNullError);
  });

  it('throws ArgumentNullError when source is undefined', () => {
    expect(() => JSLinq.from(undefined as any)).toThrow(ArgumentNullError);
  });
});

describe('Enumerable.toArray', () => {
  it('converts an array-backed sequence to array', () => {
    const result = JSLinq.from([1, 2, 3]).toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('returns empty array for empty sequence', () => {
    const result = JSLinq.from([]).toArray();
    expect(result).toEqual([]);
  });

  it('works with Set source', () => {
    const result = JSLinq.from(new Set([10, 20])).toArray();
    expect(result).toEqual([10, 20]);
  });

  it('works with generator source', () => {
    function* gen() {
      yield 'a';
      yield 'b';
    }
    const result = JSLinq.from(gen()).toArray();
    expect(result).toEqual(['a', 'b']);
  });
});

describe('Enumerable.where', () => {
  it('filters elements matching predicate', () => {
    const result = JSLinq.from([1, 2, 3, 4, 5])
      .where(x => x > 2)
      .toArray();
    expect(result).toEqual([3, 4, 5]);
  });

  it('returns empty for no matches', () => {
    const result = JSLinq.from([1, 2, 3])
      .where(x => x > 10)
      .toArray();
    expect(result).toEqual([]);
  });

  it('returns all for always-true predicate', () => {
    const result = JSLinq.from([1, 2, 3])
      .where(() => true)
      .toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('works on empty sequence', () => {
    const result = JSLinq.from([])
      .where(x => x > 0)
      .toArray();
    expect(result).toEqual([]);
  });

  it('provides index to predicate', () => {
    const indices: number[] = [];
    JSLinq.from(['a', 'b', 'c'])
      .where((_, i) => {
        indices.push(i);
        return true;
      })
      .toArray();
    expect(indices).toEqual([0, 1, 2]);
  });

  it('is lazy — does not iterate until terminal operation', () => {
    const iterated: number[] = [];
    function* source() {
      iterated.push(1);
      yield 1;
      iterated.push(2);
      yield 2;
    }
    const query = JSLinq.from(source()).where(x => x > 0);
    // Nothing iterated yet
    expect(iterated).toEqual([]);
    // Terminal operation triggers iteration
    query.toArray();
    expect(iterated).toEqual([1, 2]);
  });

  it('throws ArgumentNullError when predicate is null', () => {
    expect(() => JSLinq.from([1]).where(null as any)).toThrow(ArgumentNullError);
  });

  it('throws ArgumentNullError when predicate is undefined', () => {
    expect(() => JSLinq.from([1]).where(undefined as any)).toThrow(ArgumentNullError);
  });
});

describe('Enumerable.select', () => {
  it('projects each element', () => {
    const result = JSLinq.from([1, 2, 3])
      .select(x => x * 10)
      .toArray();
    expect(result).toEqual([10, 20, 30]);
  });

  it('works on empty sequence', () => {
    const result = JSLinq.from([])
      .select(x => x * 10)
      .toArray();
    expect(result).toEqual([]);
  });

  it('provides index to selector', () => {
    const result = JSLinq.from(['a', 'b'])
      .select((x, i) => `${i}:${x}`)
      .toArray();
    expect(result).toEqual(['0:a', '1:b']);
  });

  it('is lazy — does not iterate until terminal operation', () => {
    const iterated: number[] = [];
    function* source() {
      iterated.push(1);
      yield 1;
    }
    const query = JSLinq.from(source()).select(x => x * 2);
    expect(iterated).toEqual([]);
    query.toArray();
    expect(iterated).toEqual([1]);
  });

  it('throws ArgumentNullError when selector is null', () => {
    expect(() => JSLinq.from([1]).select(null as any)).toThrow(ArgumentNullError);
  });

  it('throws ArgumentNullError when selector is undefined', () => {
    expect(() => JSLinq.from([1]).select(undefined as any)).toThrow(ArgumentNullError);
  });
});

describe('chaining', () => {
  it('chains where + select', () => {
    const result = JSLinq.from([1, 2, 3, 4, 5])
      .where(x => x > 2)
      .select(x => x * 10)
      .toArray();
    expect(result).toEqual([30, 40, 50]);
  });

  it('chains select + where', () => {
    const result = JSLinq.from([1, 2, 3])
      .select(x => x * 2)
      .where(x => x > 3)
      .toArray();
    expect(result).toEqual([4, 6]);
  });

  it('chains multiple where', () => {
    const result = JSLinq.from([1, 2, 3, 4, 5])
      .where(x => x > 1)
      .where(x => x < 5)
      .toArray();
    expect(result).toEqual([2, 3, 4]);
  });

  it('chains multiple select', () => {
    const result = JSLinq.from([1, 2])
      .select(x => x * 10)
      .select(x => x + 1)
      .toArray();
    expect(result).toEqual([11, 21]);
  });

  // ---------- toList (alias for toArray, .NET LINQ compatibility) ----------

  it('toList returns array', () => {
    const result = JSLinq.from([1, 2, 3]).toList();
    expect(Array.isArray(result)).toBe(true);
  });

  it('toList materializes a lazy query', () => {
    let called = 0;
    const result = JSLinq.from([1, 2, 3, 4, 5])
      .where(x => { called++; return x > 2; })
      .select(x => x * 10)
      .toList();
    expect(result).toEqual([30, 40, 50]);
    // The predicate is called for all 5 elements, proving materialization
    expect(called).toBe(5);
  });

  it('toList returns same result as toArray', () => {
    const source = JSLinq.from([10, 20, 30]).where(x => x > 5);
    const arr = source.toArray();
    const lst = source.toList();
    expect(lst).toEqual(arr);
  });

  it('toList returns a new array each call', () => {
    const source = JSLinq.from([1, 2, 3]);
    const a = source.toList();
    const b = source.toList();
    expect(a).toEqual([1, 2, 3]);
    expect(b).toEqual([1, 2, 3]);
    // Mutating one should not affect the other
    a.push(99);
    expect(b).toEqual([1, 2, 3]);
  });

  it('toList on empty returns empty array', () => {
    expect(JSLinq.from([]).toList()).toEqual([]);
    expect(JSLinq.empty().toList()).toEqual([]);
  });

  it('toList via chaining returns correct result', () => {
    const result = JSLinq.range(1, 5)
      .select(x => x * 2)
      .where(x => x > 5)
      .toList();
    expect(result).toEqual([6, 8, 10]);
  });
});
