import { describe, it, expect } from 'vitest';
import { JSLinq, ArgumentNullError } from '../src/index.js';

// ============================================================
// Phase 6 tests: distinct, union, intersect, except
// ============================================================

// ---- distinct ----

describe('Enumerable.distinct', () => {
  it('removes duplicate values', () => {
    const result = JSLinq.from([1, 2, 2, 3, 3, 3, 1]).distinct().toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('works on empty sequence', () => {
    expect(JSLinq.from([]).distinct().toArray()).toEqual([]);
  });

  it('works with strings', () => {
    const result = JSLinq.from(['a', 'b', 'a', 'c', 'b']).distinct().toArray();
    expect(result).toEqual(['a', 'b', 'c']);
  });

  it('uses key selector', () => {
    const items = [{ id: 1, v: 'a' }, { id: 1, v: 'b' }, { id: 2, v: 'c' }];
    const result = JSLinq.from(items).distinct(x => x.id).toArray();
    expect(result).toEqual([{ id: 1, v: 'a' }, { id: 2, v: 'c' }]);
  });

  it('is lazy in yielding', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
      iterated.push(2); yield 2; // duplicate — should still be read to check
      iterated.push(3); yield 3;
    }
    const result = JSLinq.from(gen()).distinct().toArray();
    expect(result).toEqual([1, 2, 3]);
    expect(iterated).toEqual([1, 2, 2, 3]);
  });

  it('chains with where', () => {
    const result = JSLinq.from([1, 2, 2, 3, 4, 4])
      .where(x => x > 1)
      .distinct()
      .toArray();
    expect(result).toEqual([2, 3, 4]);
  });
});

// ---- union ----

describe('Enumerable.union', () => {
  it('combines two sequences without duplicates', () => {
    const result = JSLinq.from([1, 2, 3]).union([3, 4, 5]).toArray();
    expect(result).toEqual([1, 2, 3, 4, 5]);
  });

  it('works when first is empty', () => {
    const result = JSLinq.from([]).union([1, 2]).toArray();
    expect(result).toEqual([1, 2]);
  });

  it('works when second is empty', () => {
    const result = JSLinq.from([1, 2]).union([]).toArray();
    expect(result).toEqual([1, 2]);
  });

  it('removes duplicates within first sequence', () => {
    const result = JSLinq.from([1, 1, 2]).union([2, 3]).toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('removes duplicates within second sequence', () => {
    const result = JSLinq.from([1, 2]).union([2, 2, 3]).toArray();
    expect(result).toEqual([1, 2, 3]);
  });

  it('uses key selector', () => {
    const a = [{ id: 1, v: 'a' }, { id: 2, v: 'b' }];
    const b = [{ id: 2, v: 'x' }, { id: 3, v: 'c' }];
    const result = JSLinq.from(a).union(b, x => x.id).toArray();
    expect(result.map(x => x.id)).toEqual([1, 2, 3]);
  });

  it('throws ArgumentNullError when other is null', () => {
    expect(() => JSLinq.from([1]).union(null as any)).toThrow(ArgumentNullError);
  });

  it('is lazy', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
    }
    const query = JSLinq.from(gen()).union([3]);
    expect(iterated).toEqual([]);
    query.toArray();
    expect(iterated).toEqual([1, 2]);
  });
});

// ---- intersect ----

describe('Enumerable.intersect', () => {
  it('returns elements present in both sequences', () => {
    const result = JSLinq.from([1, 2, 3, 4]).intersect([3, 4, 5, 6]).toArray();
    expect(result).toEqual([3, 4]);
  });

  it('returns empty when no overlap', () => {
    const result = JSLinq.from([1, 2]).intersect([3, 4]).toArray();
    expect(result).toEqual([]);
  });

  it('works when first is empty', () => {
    expect(JSLinq.from([]).intersect([1, 2]).toArray()).toEqual([]);
  });

  it('works when second is empty', () => {
    expect(JSLinq.from([1, 2]).intersect([]).toArray()).toEqual([]);
  });

  it('returns distinct results (no duplicates)', () => {
    const result = JSLinq.from([1, 1, 2, 2, 3]).intersect([1, 2]).toArray();
    expect(result).toEqual([1, 2]);
  });

  it('uses key selector', () => {
    const a = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const b = [{ id: 2 }, { id: 4 }];
    const result = JSLinq.from(a).intersect(b, x => x.id).toArray();
    expect(result.map(x => x.id)).toEqual([2]);
  });

  it('throws ArgumentNullError when other is null', () => {
    expect(() => JSLinq.from([1]).intersect(null as any)).toThrow(ArgumentNullError);
  });

  it('buffers second sequence lazily (on iteration)', () => {
    // `other` is buffered when the iterator first runs, not at construction
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
    }
    const query = JSLinq.from([1, 3]).intersect(gen());
    // second NOT consumed yet — buffering is lazy
    expect(iterated).toEqual([]);
    query.toArray();
    expect(iterated).toEqual([1, 2]); // consumed during toArray()
  });
});

// ---- except ----

describe('Enumerable.except', () => {
  it('returns elements in first not in second', () => {
    const result = JSLinq.from([1, 2, 3, 4]).except([3, 4]).toArray();
    expect(result).toEqual([1, 2]);
  });

  it('returns all when no overlap', () => {
    const result = JSLinq.from([1, 2]).except([3, 4]).toArray();
    expect(result).toEqual([1, 2]);
  });

  it('returns empty when first is empty', () => {
    expect(JSLinq.from([]).except([1, 2]).toArray()).toEqual([]);
  });

  it('returns all when second is empty', () => {
    expect(JSLinq.from([1, 2]).except([]).toArray()).toEqual([1, 2]);
  });

  it('does not return duplicates', () => {
    const result = JSLinq.from([1, 1, 2, 2, 3]).except([2]).toArray();
    expect(result).toEqual([1, 3]);
  });

  it('uses key selector', () => {
    const a = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const b = [{ id: 2 }];
    const result = JSLinq.from(a).except(b, x => x.id).toArray();
    expect(result.map(x => x.id)).toEqual([1, 3]);
  });

  it('throws ArgumentNullError when other is null', () => {
    expect(() => JSLinq.from([1]).except(null as any)).toThrow(ArgumentNullError);
  });

  it('buffers second sequence lazily (on iteration)', () => {
    const iterated: number[] = [];
    function* gen() {
      iterated.push(1); yield 1;
      iterated.push(2); yield 2;
    }
    const query = JSLinq.from([1, 3]).except(gen());
    expect(iterated).toEqual([]); // not consumed until iterated
    query.toArray();
    expect(iterated).toEqual([1, 2]); // consumed during toArray()
  });
});
