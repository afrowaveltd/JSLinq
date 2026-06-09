import { describe, it, expect } from 'vitest';
import { JSLinq, Grouping, InvalidOperationError, ArgumentNullError } from '../src/index.js';

// ============================================================
// Phase 8 tests: groupBy, selectMany, toMap
// ============================================================

// ---- groupBy ----

describe('Enumerable.groupBy', () => {
  it('groups by key', () => {
    const items = [
      { cat: 'a', val: 1 },
      { cat: 'b', val: 2 },
      { cat: 'a', val: 3 },
    ];
    const groups = JSLinq.from(items).groupBy(x => x.cat).toArray();

    expect(groups.length).toBe(2);
    // Find groups by key
    const a = groups.find(g => g.key === 'a')!;
    const b = groups.find(g => g.key === 'b')!;
    expect(a).toBeInstanceOf(Grouping);
    expect(a.toArray().map(x => x.val)).toEqual([1, 3]);
    expect(b.toArray().map(x => x.val)).toEqual([2]);
  });

  it('uses element selector', () => {
    const items = [
      { cat: 'a', val: 10 },
      { cat: 'b', val: 20 },
      { cat: 'a', val: 30 },
    ];
    const groups = JSLinq.from(items)
      .groupBy(x => x.cat, x => x.val)
      .toArray();

    const a = groups.find(g => g.key === 'a')!;
    expect(a.toArray()).toEqual([10, 30]);
  });

  it('returns empty for empty sequence', () => {
    const result = JSLinq.from([] as { k: string; v: number }[])
      .groupBy(x => x.k)
      .toArray();
    expect(result).toEqual([]);
  });

  it('single group for single key', () => {
    const result = JSLinq.from([1, 2, 3]).groupBy(() => 'all').toArray();
    expect(result.length).toBe(1);
    expect(result[0].key).toBe('all');
    expect(result[0].toArray()).toEqual([1, 2, 3]);
  });

  it('each group is independently iterable', () => {
    const items = [
      { cat: 'x', val: 1 },
      { cat: 'y', val: 2 },
    ];
    const groups = JSLinq.from(items).groupBy(x => x.cat).toArray();

    const x = groups.find(g => g.key === 'x')!;
    expect(x.toArray().map(i => i.val)).toEqual([1]);
    // Can iterate again
    expect(x.toArray().map(i => i.val)).toEqual([1]);
  });

  it('throws ArgumentNullError for null keySelector', () => {
    expect(() => JSLinq.from([1]).groupBy(null as any)).toThrow(ArgumentNullError);
  });
});

// ---- selectMany ----

describe('Enumerable.selectMany', () => {
  it('flattens arrays', () => {
    const result = JSLinq.from([[1, 2], [3], [4, 5]])
      .selectMany(x => x)
      .toArray();
    expect(result).toEqual([1, 2, 3, 4, 5]);
  });

  it('works on empty outer sequence', () => {
    const result = JSLinq.from([] as number[][])
      .selectMany(x => x)
      .toArray();
    expect(result).toEqual([]);
  });

  it('works with empty inner sequences', () => {
    const result = JSLinq.from([[1, 2], [], [3]])
      .selectMany(x => x)
      .toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('is lazy', () => {
    const iterated: number[] = [];
    function* outer() {
      iterated.push(1); yield [1, 2];
      iterated.push(2); yield [3];
    }
    const query = JSLinq.from(outer()).selectMany(x => x);
    expect(iterated).toEqual([]);
    const result = query.take(2).toArray();
    expect(result).toEqual([1, 2]);
    // May have read first inner entirely but not outer item 2
    expect(iterated).toEqual([1]);
  });

  it('provides index to selector', () => {
    const result = JSLinq.from([[10], [20]])
      .selectMany((x, i) => [x[0] + i])
      .toArray();
    expect(result).toEqual([10, 21]); // [10+0, 20+1]
  });

  it('throws ArgumentNullError for null selector', () => {
    expect(() => JSLinq.from([1]).selectMany(null as any)).toThrow(ArgumentNullError);
  });
});

// ---- toMap ----

describe('Enumerable.toMap', () => {
  it('creates a Map from key/value selectors', () => {
    const items = [
      { id: 1, name: 'Alice' },
      { id: 2, name: 'Bob' },
    ];
    const map = JSLinq.from(items).toMap(
      x => x.id,
      x => x.name,
    );
    expect(map).toBeInstanceOf(Map);
    expect(map.size).toBe(2);
    expect(map.get(1)).toBe('Alice');
    expect(map.get(2)).toBe('Bob');
  });

  it('returns empty Map for empty sequence', () => {
    const map = JSLinq.from([] as { id: number }[]).toMap(
      x => x.id,
      x => x,
    );
    expect(map.size).toBe(0);
  });

  it('throws on duplicate keys', () => {
    const items = [
      { id: 1, name: 'Alice' },
      { id: 1, name: 'Bob' },
    ];
    expect(() =>
      JSLinq.from(items).toMap(x => x.id, x => x.name),
    ).toThrow(InvalidOperationError);
  });

  it('throws ArgumentNullError for null keySelector', () => {
    expect(() => JSLinq.from([1]).toMap(null as any, x => x)).toThrow(
      ArgumentNullError,
    );
  });

  it('throws ArgumentNullError for null valueSelector', () => {
    expect(() => JSLinq.from([1]).toMap(x => x, null as any)).toThrow(
      ArgumentNullError,
    );
  });
});
