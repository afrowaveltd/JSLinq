import { describe, it, expect } from 'vitest';
import { JSLinq } from '../src/index.js';

// ============================================================
// Phase 7 tests: orderBy, orderByDescending, thenBy, thenByDescending
// ============================================================

// ---- orderBy ----

describe('Enumerable.orderBy', () => {
  it('sorts numbers ascending', () => {
    const result = JSLinq.from([3, 1, 4, 2]).orderBy(x => x).toArray();
    expect(result).toEqual([1, 2, 3, 4]);
  });

  it('sorts strings ascending', () => {
    const result = JSLinq.from(['c', 'a', 'b']).orderBy(x => x).toArray();
    expect(result).toEqual(['a', 'b', 'c']);
  });

  it('works on empty sequence', () => {
    const result = JSLinq.from([]).orderBy(x => x).toArray();
    expect(result).toEqual([]);
  });

  it('works on single element', () => {
    const result = JSLinq.from([42]).orderBy(x => x).toArray();
    expect(result).toEqual([42]);
  });

  it('uses key selector', () => {
    const items = [{ v: 3 }, { v: 1 }, { v: 2 }];
    const result = JSLinq.from(items).orderBy(x => x.v).toArray();
    expect(result.map(x => x.v)).toEqual([1, 2, 3]);
  });

  it('is stable — preserves original order for equal keys', () => {
    const items = [
      { cat: 'a', val: 1 },
      { cat: 'b', val: 2 },
      { cat: 'a', val: 3 },
    ];
    const result = JSLinq.from(items).orderBy(x => x.cat).toArray();
    expect(result.map(x => x.val)).toEqual([1, 3, 2]); // a's keep order: 1 then 3
  });
});

// ---- orderByDescending ----

describe('Enumerable.orderByDescending', () => {
  it('sorts numbers descending', () => {
    const result = JSLinq.from([3, 1, 4, 2]).orderByDescending(x => x).toArray();
    expect(result).toEqual([4, 3, 2, 1]);
  });

  it('sorts strings descending', () => {
    const result = JSLinq.from(['a', 'c', 'b']).orderByDescending(x => x).toArray();
    expect(result).toEqual(['c', 'b', 'a']);
  });

  it('works on empty sequence', () => {
    const result = JSLinq.from([]).orderByDescending(x => x).toArray();
    expect(result).toEqual([]);
  });

  it('is stable for equal keys', () => {
    const items = [
      { cat: 'a', val: 1 },
      { cat: 'b', val: 2 },
      { cat: 'a', val: 3 },
    ];
    const result = JSLinq.from(items).orderByDescending(x => x.cat).toArray();
    // b first, then a's in original order
    expect(result.map(x => x.val)).toEqual([2, 1, 3]);
  });
});

// ---- thenBy ----

describe('Enumerable.thenBy', () => {
  it('adds secondary ascending sort', () => {
    const items = [
      { a: 1, b: 3 },
      { a: 1, b: 1 },
      { a: 2, b: 0 },
      { a: 1, b: 2 },
    ];
    const result = JSLinq.from(items)
      .orderBy(x => x.a)
      .thenBy(x => x.b)
      .toArray();
    expect(result.map(x => `${x.a},${x.b}`)).toEqual([
      '1,1', '1,2', '1,3', '2,0',
    ]);
  });

  it('is stable — preserves order for equal keys', () => {
    const items = [
      { cat: 'a', sub: 2 },
      { cat: 'b', sub: 1 },
      { cat: 'a', sub: 1 },
      { cat: 'a', sub: 1 }, // same cat+sub as previous a — original order
    ];
    const result = JSLinq.from(items)
      .orderBy(x => x.cat)
      .thenBy(x => x.sub)
      .toArray();
    expect(result.map(x => `${x.cat},${x.sub}`)).toEqual([
      'a,1', 'a,1', 'a,2', 'b,1',
    ]);
    // The two 'a,1' items preserve their original relative order
  });
});

// ---- thenByDescending ----

describe('Enumerable.thenByDescending', () => {
  it('adds secondary descending sort', () => {
    const items = [
      { a: 1, b: 1 },
      { a: 1, b: 3 },
      { a: 2, b: 0 },
      { a: 1, b: 2 },
    ];
    const result = JSLinq.from(items)
      .orderBy(x => x.a)
      .thenByDescending(x => x.b)
      .toArray();
    expect(result.map(x => `${x.a},${x.b}`)).toEqual([
      '1,3', '1,2', '1,1', '2,0',
    ]);
  });
});

// ---- chaining with where/select ----

describe('Ordering with filtering', () => {
  it('filters then sorts', () => {
    const result = JSLinq.from([5, 1, 8, 2, 9, 3])
      .where(x => x < 5)
      .orderBy(x => x)
      .toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('sorts then selects', () => {
    const result = JSLinq.from([3, 1, 2])
      .orderByDescending(x => x)
      .select(x => x * 10)
      .toArray();
    expect(result).toEqual([30, 20, 10]);
  });
});
