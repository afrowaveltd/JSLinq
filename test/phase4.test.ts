import { describe, it, expect } from 'vitest';
import { JSLinq, ArgumentNullError } from '../src/index.js';

// ============================================================
// Phase 4 tests: concat, append, prepend, reverse, contains, defaultIfEmpty
// ============================================================

// ---- concat ----

describe('Enumerable.concat', () => {
  it('concatenates two sequences', () => {
    const result = JSLinq.from([1, 2]).concat([3, 4]).toArray();
    expect(result).toEqual([1, 2, 3, 4]);
  });

  it('works when first is empty', () => {
    const result = JSLinq.from([]).concat([1, 2]).toArray();
    expect(result).toEqual([1, 2]);
  });

  it('works when second is empty', () => {
    const result = JSLinq.from([1, 2]).concat([]).toArray();
    expect(result).toEqual([1, 2]);
  });

  it('works when both are empty', () => {
    const result = JSLinq.from([]).concat([]).toArray();
    expect(result).toEqual([]);
  });

  it('is lazy — does not iterate until terminal', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
    }
    const query = JSLinq.from(gen()).concat([3, 4]);
    expect(iterated).toEqual([]);
    query.toArray();
    expect(iterated).toEqual([1, 2]);
  });

  it('throws ArgumentNullError when other is null', () => {
    expect(() => JSLinq.from([1]).concat(null as any)).toThrow(ArgumentNullError);
  });

  it('chains with where', () => {
    const result = JSLinq.from([1, 2, 3])
      .where(x => x > 1)
      .concat([4, 5])
      .toArray();
    expect(result).toEqual([2, 3, 4, 5]);
  });
});

// ---- append ----

describe('Enumerable.append', () => {
  it('appends element to end', () => {
    const result = JSLinq.from([1, 2]).append(3).toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('works on empty sequence', () => {
    const result = JSLinq.from([]).append(99).toArray();
    expect(result).toEqual([99]);
  });

  it('is lazy', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
    }
    const query = JSLinq.from(gen()).append(2);
    expect(iterated).toEqual([]);
    query.toArray();
    expect(iterated).toEqual([1]);
  });

  it('chains with select', () => {
    const result = JSLinq.from([1, 2])
      .select(x => x * 10)
      .append(99)
      .toArray();
    expect(result).toEqual([10, 20, 99]);
  });
});

// ---- prepend ----

describe('Enumerable.prepend', () => {
  it('prepends element to start', () => {
    const result = JSLinq.from([2, 3]).prepend(1).toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('works on empty sequence', () => {
    const result = JSLinq.from([]).prepend(99).toArray();
    expect(result).toEqual([99]);
  });

  it('is lazy', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
    }
    const query = JSLinq.from(gen()).prepend(0);
    expect(iterated).toEqual([]);
    query.toArray();
    expect(iterated).toEqual([1]);
  });

  it('chains with where', () => {
    const result = JSLinq.from([2, 3, 4])
      .prepend(1)
      .where(x => x > 1)
      .toArray();
    expect(result).toEqual([2, 3, 4]);
  });
});

// ---- reverse ----

describe('Enumerable.reverse', () => {
  it('reverses the sequence', () => {
    const result = JSLinq.from([1, 2, 3]).reverse().toArray();
    expect(result).toEqual([3, 2, 1]);
  });

  it('works on empty sequence', () => {
    const result = JSLinq.from([]).reverse().toArray();
    expect(result).toEqual([]);
  });

  it('works on single element', () => {
    const result = JSLinq.from([42]).reverse().toArray();
    expect(result).toEqual([42]);
  });

  it('is eager — buffers entire sequence', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
      iterated.push(3); yield 3;
    }
    const query = JSLinq.from(gen()).reverse();
    // reverse() itself is lazy (returns Enumerable), but its iterator buffers
    expect(iterated).toEqual([]);
    query.toArray();
    expect(iterated).toEqual([1, 2, 3]); // all consumed during buffering
  });

  it('chains with take', () => {
    const result = JSLinq.from([1, 2, 3, 4, 5])
      .reverse()
      .take(2)
      .toArray();
    expect(result).toEqual([5, 4]);
  });
});

// ---- contains ----

describe('Enumerable.contains', () => {
  it('returns true if value is present', () => {
    expect(JSLinq.from([1, 2, 3]).contains(2)).toBe(true);
  });

  it('returns false if value is absent', () => {
    expect(JSLinq.from([1, 2, 3]).contains(99)).toBe(false);
  });

  it('returns false for empty sequence', () => {
    expect(JSLinq.from([]).contains(1)).toBe(false);
  });

  it('uses strict equality (===)', () => {
    expect(JSLinq.from(['1', '2']).contains(1 as any)).toBe(false);
  });

  it('short-circuits on first match', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
      iterated.push(3); yield 3;
    }
    const result = JSLinq.from(gen()).contains(2);
    expect(result).toBe(true);
    expect(iterated).toEqual([1, 2]); // stopped at 2
  });

  it('works with NaN (SameValueZero not needed, NaN !== NaN)', () => {
    // .NET uses default comparer; we use === so NaN !== NaN
    expect(JSLinq.from([NaN]).contains(NaN)).toBe(false);
  });
});

// ---- defaultIfEmpty ----

describe('Enumerable.defaultIfEmpty', () => {
  it('returns source if not empty', () => {
    const result = JSLinq.from([1, 2]).defaultIfEmpty(99).toArray();
    expect(result).toEqual([1, 2]);
  });

  it('returns default value if empty', () => {
    const result = JSLinq.from([]).defaultIfEmpty(99).toArray();
    expect(result).toEqual([99]);
  });

  it('is lazy — does not consume source unnecessarily', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
    }
    const query = JSLinq.from(gen()).defaultIfEmpty(99);
    expect(iterated).toEqual([]);
    query.toArray();
    expect(iterated).toEqual([1, 2]);
  });

  it('chains with where', () => {
    const result = JSLinq.from([1, 2, 3])
      .where(x => x > 10)
      .defaultIfEmpty(0)
      .toArray();
    expect(result).toEqual([0]);
  });
});
