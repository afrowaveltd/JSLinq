import { describe, it, expect } from 'vitest';
import { JSLinq, ArgumentOutOfRangeError, ArgumentNullError } from '../src/index.js';

// ============================================================
// Phase 3 tests: take, skip, takeWhile, skipWhile, elementAt, elementAtOrDefault
// ============================================================

// ---- take ----

describe('Enumerable.take', () => {
  it('returns first N elements', () => {
    const result = JSLinq.from([1, 2, 3, 4, 5]).take(3).toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('returns all elements if count exceeds sequence length', () => {
    const result = JSLinq.from([1, 2]).take(10).toArray();
    expect(result).toEqual([1, 2]);
  });

  it('returns empty for count 0', () => {
    const result = JSLinq.from([1, 2, 3]).take(0).toArray();
    expect(result).toEqual([]);
  });

  it('returns empty for empty sequence', () => {
    const result = JSLinq.from([]).take(3).toArray();
    expect(result).toEqual([]);
  });

  it('is lazy — does not iterate beyond taken elements', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
      iterated.push(3); yield 3;
      iterated.push(4); yield 4;
    }
    const result = JSLinq.from(gen()).take(2).toArray();
    expect(result).toEqual([1, 2]);
    expect(iterated).toEqual([1, 2]); // 3 and 4 never iterated
  });

  it('throws ArgumentOutOfRangeError for negative count', () => {
    expect(() => JSLinq.from([1]).take(-1)).toThrow(ArgumentOutOfRangeError);
  });

  it('chains with where', () => {
    const result = JSLinq.from([1, 2, 3, 4, 5])
      .where(x => x > 2)
      .take(2)
      .toArray();
    expect(result).toEqual([3, 4]);
  });
});

// ---- skip ----

describe('Enumerable.skip', () => {
  it('skips first N elements', () => {
    const result = JSLinq.from([1, 2, 3, 4, 5]).skip(2).toArray();
    expect(result).toEqual([3, 4, 5]);
  });

  it('returns empty if count exceeds sequence length', () => {
    const result = JSLinq.from([1, 2]).skip(10).toArray();
    expect(result).toEqual([]);
  });

  it('returns all elements for count 0', () => {
    const result = JSLinq.from([1, 2, 3]).skip(0).toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('returns empty for empty sequence', () => {
    const result = JSLinq.from([]).skip(3).toArray();
    expect(result).toEqual([]);
  });

  it('is lazy — does not iterate skipped elements unnecessarily after skip', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
      iterated.push(3); yield 3;
    }
    const query = JSLinq.from(gen()).skip(2);
    // Nothing iterated yet
    expect(iterated).toEqual([]);
    query.toArray();
    expect(iterated).toEqual([1, 2, 3]); // all iterated (skip must read and discard)
  });

  it('throws ArgumentOutOfRangeError for negative count', () => {
    expect(() => JSLinq.from([1]).skip(-1)).toThrow(ArgumentOutOfRangeError);
  });

  it('chains with take (pagination)', () => {
    const result = JSLinq.from([1, 2, 3, 4, 5, 6])
      .skip(2)
      .take(3)
      .toArray();
    expect(result).toEqual([3, 4, 5]);
  });
});

// ---- takeWhile ----

describe('Enumerable.takeWhile', () => {
  it('takes elements while predicate is true', () => {
    const result = JSLinq.from([1, 2, 3, 4, 5])
      .takeWhile(x => x < 4)
      .toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('returns empty if first element fails predicate', () => {
    const result = JSLinq.from([5, 4, 3])
      .takeWhile(x => x < 4)
      .toArray();
    expect(result).toEqual([]);
  });

  it('returns all if all match predicate', () => {
    const result = JSLinq.from([1, 2, 3])
      .takeWhile(x => x < 10)
      .toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('returns empty for empty sequence', () => {
    const result = JSLinq.from([])
      .takeWhile(x => x > 0)
      .toArray();
    expect(result).toEqual([]);
  });

  it('provides index to predicate', () => {
    const result = JSLinq.from([10, 20, 30, 40])
      .takeWhile((_, i) => i < 2)
      .toArray();
    expect(result).toEqual([10, 20]);
  });

  it('is lazy — stops on first failure', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
      iterated.push(3); yield 3;
      iterated.push(4); yield 4;
    }
    const result = JSLinq.from(gen()).takeWhile(x => x < 3).toArray();
    expect(result).toEqual([1, 2]);
    expect(iterated).toEqual([1, 2, 3]); // 3 is read to test predicate, 4 never read
  });

  it('throws ArgumentNullError when predicate is null', () => {
    expect(() => JSLinq.from([1]).takeWhile(null as any)).toThrow(ArgumentNullError);
  });
});

// ---- skipWhile ----

describe('Enumerable.skipWhile', () => {
  it('skips elements while predicate is true', () => {
    const result = JSLinq.from([1, 2, 3, 4, 5])
      .skipWhile(x => x < 3)
      .toArray();
    expect(result).toEqual([3, 4, 5]);
  });

  it('returns all if first element fails predicate', () => {
    const result = JSLinq.from([5, 4, 3])
      .skipWhile(x => x < 4)
      .toArray();
    expect(result).toEqual([5, 4, 3]);
  });

  it('returns empty if all match predicate', () => {
    const result = JSLinq.from([1, 2, 3])
      .skipWhile(x => x < 10)
      .toArray();
    expect(result).toEqual([]);
  });

  it('returns empty for empty sequence', () => {
    const result = JSLinq.from([])
      .skipWhile(x => x > 0)
      .toArray();
    expect(result).toEqual([]);
  });

  it('provides index to predicate', () => {
    const result = JSLinq.from([10, 20, 30, 40])
      .skipWhile((_, i) => i < 2)
      .toArray();
    expect(result).toEqual([30, 40]);
  });

  it('is lazy — yields remaining after first failure', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
      iterated.push(3); yield 3;
      iterated.push(4); yield 4;
    }
    const query = JSLinq.from(gen()).skipWhile(x => x < 3);
    expect(iterated).toEqual([]);
    query.toArray();
    expect(iterated).toEqual([1, 2, 3, 4]);
  });

  it('throws ArgumentNullError when predicate is null', () => {
    expect(() => JSLinq.from([1]).skipWhile(null as any)).toThrow(ArgumentNullError);
  });
});

// ---- elementAt ----

describe('Enumerable.elementAt', () => {
  it('returns element at valid index', () => {
    expect(JSLinq.from([10, 20, 30]).elementAt(1)).toBe(20);
  });

  it('returns first element at index 0', () => {
    expect(JSLinq.from([10, 20]).elementAt(0)).toBe(10);
  });

  it('returns last element', () => {
    expect(JSLinq.from([10, 20, 30]).elementAt(2)).toBe(30);
  });

  it('throws ArgumentOutOfRangeError for negative index', () => {
    expect(() => JSLinq.from([1]).elementAt(-1)).toThrow(ArgumentOutOfRangeError);
  });

  it('throws ArgumentOutOfRangeError for index beyond length', () => {
    expect(() => JSLinq.from([1, 2]).elementAt(5)).toThrow(ArgumentOutOfRangeError);
  });

  it('throws ArgumentOutOfRangeError for empty sequence', () => {
    expect(() => JSLinq.from([]).elementAt(0)).toThrow(ArgumentOutOfRangeError);
  });

  it('is eager — iterates only up to index', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
      iterated.push(3); yield 3;
      iterated.push(4); yield 4;
    }
    const result = JSLinq.from(gen()).elementAt(1);
    expect(result).toBe(2);
    expect(iterated).toEqual([1, 2]); // stopped at index 1
  });
});

// ---- elementAtOrDefault ----

describe('Enumerable.elementAtOrDefault', () => {
  it('returns element at valid index', () => {
    expect(JSLinq.from([10, 20, 30]).elementAtOrDefault(1, 99)).toBe(20);
  });

  it('returns default for negative index', () => {
    expect(JSLinq.from([10, 20]).elementAtOrDefault(-1, 99)).toBe(99);
  });

  it('returns default for index beyond length', () => {
    expect(JSLinq.from([1, 2]).elementAtOrDefault(5, 99)).toBe(99);
  });

  it('returns default for empty sequence', () => {
    expect(JSLinq.from([]).elementAtOrDefault(0, 99)).toBe(99);
  });

  it('returns null as default', () => {
    expect(JSLinq.from([] as number[]).elementAtOrDefault(0, null as any)).toBeNull();
  });

  it('returns undefined as default', () => {
    expect(JSLinq.from([] as number[]).elementAtOrDefault(0, undefined as any)).toBeUndefined();
  });
});
