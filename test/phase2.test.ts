import { describe, it, expect } from 'vitest';
import { JSLinq, NoElementsError, NoMatchError, ArgumentNullError, MoreThanOneMatchError } from '../src/index.js';

// ============================================================
// Phase 2 tests: count, any, all, first, firstOrDefault, last, lastOrDefault
// ============================================================

// ---- count ----

describe('Enumerable.count', () => {
  it('returns count of all elements without predicate', () => {
    expect(JSLinq.from([1, 2, 3]).count()).toBe(3);
  });

  it('returns 0 for empty sequence', () => {
    expect(JSLinq.from([]).count()).toBe(0);
  });

  it('counts only elements matching predicate', () => {
    expect(JSLinq.from([1, 2, 3, 4, 5]).count(x => x > 2)).toBe(3);
  });

  it('returns 0 when no elements match predicate', () => {
    expect(JSLinq.from([1, 2, 3]).count(x => x > 10)).toBe(0);
  });

  it('provides index to predicate', () => {
    const indices: number[] = [];
    JSLinq.from(['a', 'b', 'c']).count((_, i) => {
      indices.push(i);
      return true;
    });
    expect(indices).toEqual([0, 1, 2]);
  });

  it('works with generator source', () => {
    function* gen() {
      yield 1;
      yield 2;
    }
    expect(JSLinq.from(gen()).count()).toBe(2);
  });
});

// ---- any ----

describe('Enumerable.any', () => {
  it('returns true if sequence has elements', () => {
    expect(JSLinq.from([1]).any()).toBe(true);
  });

  it('returns false for empty sequence', () => {
    expect(JSLinq.from([]).any()).toBe(false);
  });

  it('returns true if any element matches predicate', () => {
    expect(JSLinq.from([1, 2, 3]).any(x => x > 2)).toBe(true);
  });

  it('returns false if no element matches predicate', () => {
    expect(JSLinq.from([1, 2, 3]).any(x => x > 10)).toBe(false);
  });

  it('short-circuits on first match', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1);
      yield 1;
      iterated.push(2);
      yield 2;
      iterated.push(3);
      yield 3;
    }
    const result = JSLinq.from(gen()).any(x => x === 1);
    expect(result).toBe(true);
    expect(iterated).toEqual([1]); // stopped after first match
  });

  it('provides index to predicate', () => {
    const indices: number[] = [];
    JSLinq.from(['a', 'b']).any((_, i) => {
      indices.push(i);
      return false;
    });
    expect(indices).toEqual([0, 1]);
  });
});

// ---- all ----

describe('Enumerable.all', () => {
  it('returns true if all elements match predicate', () => {
    expect(JSLinq.from([2, 4, 6]).all(x => x % 2 === 0)).toBe(true);
  });

  it('returns false if any element fails predicate', () => {
    expect(JSLinq.from([2, 3, 6]).all(x => x % 2 === 0)).toBe(false);
  });

  it('returns true for empty sequence (vacuous truth)', () => {
    expect(JSLinq.from([]).all(x => x > 0)).toBe(true);
  });

  it('short-circuits on first failure', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1);
      yield 1;
      iterated.push(2);
      yield 2;
      iterated.push(3);
      yield 3;
    }
    const result = JSLinq.from(gen()).all(x => {
      return x < 2;
    });
    expect(result).toBe(false);
    expect(iterated).toEqual([1, 2]); // stopped at 2
  });

  it('throws ArgumentNullError when predicate is null', () => {
    expect(() => JSLinq.from([1]).all(null as any)).toThrow(ArgumentNullError);
  });

  it('throws ArgumentNullError when predicate is undefined', () => {
    expect(() => JSLinq.from([1]).all(undefined as any)).toThrow(ArgumentNullError);
  });
});

// ---- first ----

describe('Enumerable.first', () => {
  it('returns first element without predicate', () => {
    expect(JSLinq.from([10, 20, 30]).first()).toBe(10);
  });

  it('returns first matching element with predicate', () => {
    expect(JSLinq.from([1, 2, 3, 4]).first(x => x > 2)).toBe(3);
  });

  it('throws NoElementsError on empty sequence', () => {
    expect(() => JSLinq.from([]).first()).toThrow(NoElementsError);
  });

  it('throws NoMatchError when no element matches predicate', () => {
    expect(() => JSLinq.from([1, 2]).first(x => x > 10)).toThrow(NoMatchError);
  });

  it('short-circuits on first match', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1);
      yield 1;
      iterated.push(2);
      yield 2;
    }
    const result = JSLinq.from(gen()).first(x => x > 0);
    expect(result).toBe(1);
    expect(iterated).toEqual([1]);
  });
});

// ---- firstOrDefault ----

describe('Enumerable.firstOrDefault', () => {
  it('returns first element without predicate', () => {
    expect(JSLinq.from([10, 20]).firstOrDefault(99)).toBe(10);
  });

  it('returns default for empty sequence', () => {
    expect(JSLinq.from([]).firstOrDefault(99)).toBe(99);
  });

  it('returns first matching element with predicate', () => {
    expect(JSLinq.from([1, 2, 3]).firstOrDefault(x => x > 2, 99)).toBe(3);
  });

  it('returns default when no element matches predicate', () => {
    expect(JSLinq.from([1, 2]).firstOrDefault(x => x > 10, 99)).toBe(99);
  });

  it('returns null as default value', () => {
    expect(JSLinq.from([] as number[]).firstOrDefault(null as any)).toBeNull();
  });

  it('returns undefined as default value', () => {
    expect(JSLinq.from([] as number[]).firstOrDefault(undefined as any)).toBeUndefined();
  });
});

// ---- last ----

describe('Enumerable.last', () => {
  it('returns last element without predicate', () => {
    expect(JSLinq.from([10, 20, 30]).last()).toBe(30);
  });

  it('returns last matching element with predicate', () => {
    expect(JSLinq.from([1, 2, 3, 4, 5]).last(x => x < 4)).toBe(3);
  });

  it('throws NoElementsError on empty sequence', () => {
    expect(() => JSLinq.from([]).last()).toThrow(NoElementsError);
  });

  it('throws NoMatchError when no element matches predicate', () => {
    expect(() => JSLinq.from([1, 2]).last(x => x > 10)).toThrow(NoMatchError);
  });

  it('consumes entire sequence (eager)', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1);
      yield 1;
      iterated.push(2);
      yield 2;
      iterated.push(3);
      yield 3;
    }
    const result = JSLinq.from(gen()).last();
    expect(result).toBe(3);
    expect(iterated).toEqual([1, 2, 3]);
  });
});

// ---- lastOrDefault ----

describe('Enumerable.lastOrDefault', () => {
  it('returns last element without predicate', () => {
    expect(JSLinq.from([10, 20]).lastOrDefault(99)).toBe(20);
  });

  it('returns default for empty sequence', () => {
    expect(JSLinq.from([]).lastOrDefault(99)).toBe(99);
  });

  it('returns last matching element with predicate', () => {
    expect(JSLinq.from([1, 2, 3, 4]).lastOrDefault(x => x < 3, 99)).toBe(2);
  });

  it('returns default when no element matches predicate', () => {
    expect(JSLinq.from([1, 2]).lastOrDefault(x => x > 10, 99)).toBe(99);
  });

  it('returns null as default value', () => {
    expect(JSLinq.from([] as number[]).lastOrDefault(null as any)).toBeNull();
  });

  it('returns undefined as default value', () => {
    expect(JSLinq.from([] as number[]).lastOrDefault(undefined as any)).toBeUndefined();
  });
});

// ---- single ----

describe('single', () => {
  it('returns the only element', () => {
    expect(JSLinq.from([42]).single()).toBe(42);
  });

  it('returns the only element matching predicate', () => {
    expect(JSLinq.from([1, 2, 3]).single(x => x === 2)).toBe(2);
  });

  it('throws NoElementsError on empty sequence', () => {
    expect(() => JSLinq.from([]).single()).toThrow(NoElementsError);
  });

  it('throws NoMatchError when no element matches predicate', () => {
    expect(() => JSLinq.from([1, 2]).single(x => x > 5)).toThrow(NoMatchError);
  });

  it('throws MoreThanOneMatchError with multiple elements', () => {
    expect(() => JSLinq.from([1, 2, 3]).single()).toThrow(MoreThanOneMatchError);
  });

  it('throws MoreThanOneMatchError when multiple elements match predicate', () => {
    expect(() => JSLinq.from([1, 2, 3]).single(x => x > 1)).toThrow(MoreThanOneMatchError);
  });

  it('works with predicate on single-element sequence', () => {
    expect(JSLinq.from([5]).single(x => x > 0)).toBe(5);
  });

  it('throws MoreThanOneMatchError even on first two', () => {
    // single() should detect the second element and throw before iterating further
    expect(() => JSLinq.from([1, 2]).single()).toThrow(MoreThanOneMatchError);
  });
});

// ---- singleOrDefault ----

describe('singleOrDefault', () => {
  it('returns the only element', () => {
    expect(JSLinq.from([42]).singleOrDefault(99)).toBe(42);
  });

  it('returns default on empty sequence', () => {
    expect(JSLinq.from([]).singleOrDefault(99)).toBe(99);
  });

  it('returns the only element matching predicate', () => {
    expect(JSLinq.from([1, 2, 3]).singleOrDefault(x => x === 2, 99)).toBe(2);
  });

  it('returns default when no element matches predicate', () => {
    expect(JSLinq.from([1, 2]).singleOrDefault(x => x > 5, 99)).toBe(99);
  });

  it('throws MoreThanOneMatchError with multiple elements', () => {
    expect(() => JSLinq.from([1, 2, 3]).singleOrDefault(99)).toThrow(MoreThanOneMatchError);
  });

  it('throws MoreThanOneMatchError when multiple elements match predicate', () => {
    expect(() => JSLinq.from([1, 2, 3]).singleOrDefault(x => x > 1, 99)).toThrow(MoreThanOneMatchError);
  });

  it('works with lazy sequence', () => {
    expect(JSLinq.from([1, 2, 3]).where(x => x > 2).singleOrDefault(99)).toBe(3);
  });
});
