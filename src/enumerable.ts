/**
 * Enumerable<T> — the core lazy wrapper around an iterable.
 *
 * Query methods (where, select, take, skip, etc.) return new Enumerable instances
 * without consuming the source. Terminal methods (toArray, count, first, etc.)
 * iterate the source and produce a concrete result.
 */

import {
  ArgumentNullError,
  ArgumentOutOfRangeError,
  InvalidOperationError,
  MoreThanOneMatchError,
  NoElementsError,
  NoMatchError,
} from './errors.js';

/**
 * Creates a comparer function for ordering.
 * Attaches an original-index tiebreaker for stable sort.
 */
function createOrderedComparer<T, K>(
  keySelector: (item: T) => K,
  ascending: boolean,
): (a: IndexedItem<T>, b: IndexedItem<T>) => number {
  const multiplier = ascending ? 1 : -1;
  return (a, b) => {
    const ka = keySelector(a.value);
    const kb = keySelector(b.value);
    if (ka < kb) return -1 * multiplier;
    if (ka > kb) return 1 * multiplier;
    // Equal keys — return 0 so subsequent comparers (thenBy) get a chance.
    // The final sort loop already falls back to a.index - b.index for stability.
    return 0;
  };
}

interface IndexedItem<T> {
  index: number;
  value: T;
}

export class Enumerable<T> implements Iterable<T> {
  protected readonly _source: Iterable<T>;

  constructor(source: Iterable<T>) {
    if (source == null) {
      throw new ArgumentNullError('source');
    }
    this._source = source;
  }

  // ---- Iterable protocol ----

  [Symbol.iterator](): Iterator<T> {
    return this._source[Symbol.iterator]();
  }

  // ---- Query methods (lazy) ----

  /**
   * Filters a sequence based on a predicate.
   * Lazy — does not iterate until a terminal operation is called.
   */
  where(predicate: (item: T, index: number) => boolean): Enumerable<T> {
    if (predicate == null) {
      throw new ArgumentNullError('predicate');
    }
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        const it = source[Symbol.iterator]();
        let index = 0;
        return {
          next(): IteratorResult<T> {
            let result = it.next();
            while (!result.done) {
              if (predicate(result.value, index++)) {
                return result;
              }
              result = it.next();
            }
            return { done: true, value: undefined as any };
          },
        };
      },
    });
  }

  /**
   * Projects each element into a new form.
   * Lazy — does not iterate until a terminal operation is called.
   */
  select<R>(selector: (item: T, index: number) => R): Enumerable<R> {
    if (selector == null) {
      throw new ArgumentNullError('selector');
    }
    const source = this;
    return new Enumerable<R>({
      [Symbol.iterator](): Iterator<R> {
        const it = source[Symbol.iterator]();
        let index = 0;
        return {
          next(): IteratorResult<R> {
            const result = it.next();
            if (result.done) {
              return { done: true, value: undefined as any };
            }
            return { done: false, value: selector(result.value, index++) };
          },
        };
      },
    });
  }

  /**
   * Returns a specified number of contiguous elements from the start.
   * Lazy — stops after yielding `count` elements.
   */
  take(count: number): Enumerable<T> {
    if (count < 0) {
      throw new ArgumentOutOfRangeError('count');
    }
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        const it = source[Symbol.iterator]();
        let yielded = 0;
        return {
          next(): IteratorResult<T> {
            if (yielded >= count) {
              return { done: true, value: undefined as any };
            }
            const result = it.next();
            if (result.done) {
              return { done: true, value: undefined as any };
            }
            yielded++;
            return result;
          },
        };
      },
    });
  }

  /**
   * Bypasses a specified number of elements and returns the remainder.
   * Lazy — skips `count` elements before yielding.
   */
  skip(count: number): Enumerable<T> {
    if (count < 0) {
      throw new ArgumentOutOfRangeError('count');
    }
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        const it = source[Symbol.iterator]();
        let skipped = 0;
        // Skip the first `count` elements
        while (skipped < count) {
          const result = it.next();
          if (result.done) {
            return { next: () => ({ done: true, value: undefined as any }) };
          }
          skipped++;
        }
        return it;
      },
    });
  }

  /**
   * Returns elements from the start as long as a predicate is true.
   * Lazy — stops on first failure.
   */
  takeWhile(predicate: (item: T, index: number) => boolean): Enumerable<T> {
    if (predicate == null) {
      throw new ArgumentNullError('predicate');
    }
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        const it = source[Symbol.iterator]();
        let index = 0;
        let done = false;
        return {
          next(): IteratorResult<T> {
            if (done) {
              return { done: true, value: undefined as any };
            }
            const result = it.next();
            if (result.done) {
              done = true;
              return { done: true, value: undefined as any };
            }
            if (!predicate(result.value, index++)) {
              done = true;
              return { done: true, value: undefined as any };
            }
            return result;
          },
        };
      },
    });
  }

  /**
   * Bypasses elements as long as a predicate is true and returns the remainder.
   * Lazy — skips until predicate fails, then yields all remaining.
   */
  skipWhile(predicate: (item: T, index: number) => boolean): Enumerable<T> {
    if (predicate == null) {
      throw new ArgumentNullError('predicate');
    }
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        const it = source[Symbol.iterator]();
        let index = 0;
        let skipping = true;
        return {
          next(): IteratorResult<T> {
            while (skipping) {
              const result = it.next();
              if (result.done) {
                return { done: true, value: undefined as any };
              }
              if (!predicate(result.value, index++)) {
                skipping = false;
                return result;
              }
            }
            return it.next();
          },
        };
      },
    });
  }

  /**
   * Returns the element at a specified index.
   * Eager — iterates up to the index. Throws if out of range.
   */
  elementAt(index: number): T {
    if (index < 0) {
      throw new ArgumentOutOfRangeError('index');
    }
    let i = 0;
    for (const item of this) {
      if (i === index) {
        return item;
      }
      i++;
    }
    throw new ArgumentOutOfRangeError('index');
  }

  /**
   * Returns the element at a specified index, or a default value if out of range.
   * Eager — iterates up to the index.
   */
  elementAtOrDefault(index: number, defaultValue: T): T {
    if (index < 0) {
      return defaultValue;
    }
    let i = 0;
    for (const item of this) {
      if (i === index) {
        return item;
      }
      i++;
    }
    return defaultValue;
  }

  /**
   * Concatenates another sequence to this one.
   * Lazy — yields all from source, then all from `other`.
   */
  concat(other: Iterable<T>): Enumerable<T> {
    if (other == null) {
      throw new ArgumentNullError('other');
    }
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        const first = source[Symbol.iterator]();
        let second: Iterator<T> | null = null;
        let onSecond = false;
        return {
          next(): IteratorResult<T> {
            if (!onSecond) {
              const result = first.next();
              if (!result.done) {
                return result;
              }
              onSecond = true;
              second = other[Symbol.iterator]();
            }
            return second!.next();
          },
        };
      },
    });
  }

  /**
   * Appends a single element to the end of the sequence.
   * Lazy — yields all from source, then the appended value.
   */
  append(element: T): Enumerable<T> {
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        const it = source[Symbol.iterator]();
        let sourceExhausted = false;
        let appendedYielded = false;
        return {
          next(): IteratorResult<T> {
            if (!sourceExhausted) {
              const result = it.next();
              if (!result.done) {
                return result;
              }
              sourceExhausted = true;
            }
            if (!appendedYielded) {
              appendedYielded = true;
              return { done: false, value: element };
            }
            return { done: true, value: undefined as any };
          },
        };
      },
    });
  }

  /**
   * Prepends a single element to the start of the sequence.
   * Lazy — yields the prepended value first, then all from source.
   */
  prepend(element: T): Enumerable<T> {
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        const it = source[Symbol.iterator]();
        let prepended = false;
        return {
          next(): IteratorResult<T> {
            if (!prepended) {
              prepended = true;
              return { done: false, value: element };
            }
            return it.next();
          },
        };
      },
    });
  }

  /**
   * Inverts the order of elements in the sequence.
   * Eager — must buffer the entire sequence to reverse it.
   */
  reverse(): Enumerable<T> {
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        const items = Array.from(source);
        let index = items.length;
        return {
          next(): IteratorResult<T> {
            if (index > 0) {
              return { done: false, value: items[--index] };
            }
            return { done: true, value: undefined as any };
          },
        };
      },
    });
  }

  /**
   * Determines whether a value is in the sequence.
   * Uses SameValueZero (===) comparison. Short-circuits on first match.
   */
  contains(value: T): boolean {
    for (const item of this) {
      if (item === value) {
        return true;
      }
    }
    return false;
  }

  /**
   * Returns the sequence if it has elements; otherwise a sequence with a single default value.
   * Lazy — yields source elements or the default.
   */
  defaultIfEmpty(defaultValue: T): Enumerable<T> {
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        const it = source[Symbol.iterator]();
        let first = it.next();
        if (first.done) {
          // Empty — yield default once
          let yielded = false;
          return {
            next(): IteratorResult<T> {
              if (!yielded) {
                yielded = true;
                return { done: false, value: defaultValue };
              }
              return { done: true, value: undefined as any };
            },
          };
        }
        // Non-empty — yield first result then delegate
        let firstYielded = false;
        return {
          next(): IteratorResult<T> {
            if (!firstYielded) {
              firstYielded = true;
              return first;
            }
            return it.next();
          },
        };
      },
    });
  }

  // ---- Set operations (lazy where possible) ----

  /**
   * Returns distinct elements from the sequence, using a key selector or SameValueZero comparison.
   * Eager — buffers seen keys to detect duplicates, but yields lazily.
   */
  distinct(): Enumerable<T>;
  distinct<K>(keySelector: (item: T) => K): Enumerable<T>;
  distinct<K>(keySelector?: (item: T) => K): Enumerable<T> {
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        const it = source[Symbol.iterator]();
        const seen = new Set<K | T>();
        return {
          next(): IteratorResult<T> {
            let result = it.next();
            while (!result.done) {
              const key = keySelector ? keySelector(result.value) : result.value;
              if (!seen.has(key)) {
                seen.add(key);
                return result;
              }
              result = it.next();
            }
            return { done: true, value: undefined as any };
          },
        };
      },
    });
  }

  /**
   * Produces the union of two sequences (distinct elements from both).
   * Eager — buffers seen keys, but yields lazily.
   */
  union(other: Iterable<T>): Enumerable<T>;
  union<K>(other: Iterable<T>, keySelector: (item: T) => K): Enumerable<T>;
  union<K>(other: Iterable<T>, keySelector?: (item: T) => K): Enumerable<T> {
    if (other == null) {
      throw new ArgumentNullError('other');
    }
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        const first = source[Symbol.iterator]();
        const seen = new Set<K | T>();
        let onSecond = false;
        let secondIt: Iterator<T> | null = null;
        return {
          next(): IteratorResult<T> {
            const currentIt = onSecond ? secondIt! : first;
            let result = currentIt.next();
            while (!result.done) {
              const key = keySelector ? keySelector(result.value) : result.value;
              if (!seen.has(key)) {
                seen.add(key);
                return result;
              }
              result = currentIt.next();
            }
            if (!onSecond) {
              onSecond = true;
              secondIt = other[Symbol.iterator]();
              return this.next();
            }
            return { done: true, value: undefined as any };
          },
        };
      },
    });
  }

  /**
   * Produces the intersection of two sequences (elements present in both).
   * Eager — buffers second sequence, then yields from first lazily.
   */
  intersect(other: Iterable<T>): Enumerable<T>;
  intersect<K>(other: Iterable<T>, keySelector: (item: T) => K): Enumerable<T>;
  intersect<K>(other: Iterable<T>, keySelector?: (item: T) => K): Enumerable<T> {
    if (other == null) {
      throw new ArgumentNullError('other');
    }
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        // Buffer all keys from second sequence
        const otherKeys = new Set<K | T>();
        for (const item of other) {
          otherKeys.add(keySelector ? keySelector(item) : item);
        }
        const it = source[Symbol.iterator]();
        const yielded = new Set<K | T>();
        return {
          next(): IteratorResult<T> {
            let result = it.next();
            while (!result.done) {
              const key = keySelector ? keySelector(result.value) : result.value;
              if (otherKeys.has(key) && !yielded.has(key)) {
                yielded.add(key);
                return result;
              }
              result = it.next();
            }
            return { done: true, value: undefined as any };
          },
        };
      },
    });
  }

  /**
   * Produces the set difference (elements in source not in other).
   * Eager — buffers other sequence, then yields from first lazily.
   */
  except(other: Iterable<T>): Enumerable<T>;
  except<K>(other: Iterable<T>, keySelector: (item: T) => K): Enumerable<T>;
  except<K>(other: Iterable<T>, keySelector?: (item: T) => K): Enumerable<T> {
    if (other == null) {
      throw new ArgumentNullError('other');
    }
    const source = this;
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        // Buffer all keys from second sequence
        const otherKeys = new Set<K | T>();
        for (const item of other) {
          otherKeys.add(keySelector ? keySelector(item) : item);
        }
        const it = source[Symbol.iterator]();
        const yielded = new Set<K | T>();
        return {
          next(): IteratorResult<T> {
            let result = it.next();
            while (!result.done) {
              const key = keySelector ? keySelector(result.value) : result.value;
              if (!otherKeys.has(key) && !yielded.has(key)) {
                yielded.add(key);
                return result;
              }
              result = it.next();
            }
            return { done: true, value: undefined as any };
          },
        };
      },
    });
  }

  // ---- Ordering methods (eager — must buffer entire sequence) ----

  /**
   * Sorts elements in ascending order by a key.
   * Default comparer uses < and > for numeric/string comparison.
   * Stable sort is guaranteed via a tie-breaking index.
   */
  orderBy<K>(keySelector: (item: T) => K): OrderedEnumerable<T> {
    return new OrderedEnumerable<T>(
      this,
      createOrderedComparer(keySelector, true),
    );
  }

  /**
   * Sorts elements in descending order by a key.
   */
  orderByDescending<K>(keySelector: (item: T) => K): OrderedEnumerable<T> {
    return new OrderedEnumerable<T>(
      this,
      createOrderedComparer(keySelector, false),
    );
  }

  // ---- Grouping and flattening ----

  /**
   * Groups elements by a key selector.
   * Eager — consumes the entire sequence.
   * Each group has a `key` property and is an iterable of elements.
   */
  groupBy<K>(
    keySelector: (item: T) => K,
  ): Enumerable<Grouping<K, T>>;
  groupBy<K, E>(
    keySelector: (item: T) => K,
    elementSelector: (item: T) => E,
  ): Enumerable<Grouping<K, E>>;
  groupBy<K, E>(
    keySelector: (item: T) => K,
    elementSelector?: (item: T) => E,
  ): Enumerable<Grouping<K, T | E>> {
    if (keySelector == null) {
      throw new ArgumentNullError('keySelector');
    }
    const map = new Map<K, (T | E)[]>();
    for (const item of this) {
      const key = keySelector(item);
      let list = map.get(key);
      if (!list) {
        list = [];
        map.set(key, list);
      }
      list.push(elementSelector ? elementSelector(item) : item);
    }
    const groups: Grouping<K, T | E>[] = [];
    for (const [key, elements] of map) {
      groups.push(new Grouping(key, elements));
    }
    return new Enumerable<Grouping<K, T | E>>(groups);
  }

  /**
   * Projects each element to a sequence and flattens the result.
   * Lazy — yields from each inner sequence in order.
   */
  selectMany<R>(
    selector: (item: T, index: number) => Iterable<R>,
  ): Enumerable<R> {
    if (selector == null) {
      throw new ArgumentNullError('selector');
    }
    const source = this;
    return new Enumerable<R>({
      [Symbol.iterator](): Iterator<R> {
        const outer = source[Symbol.iterator]();
        let inner: Iterator<R> | null = null;
        let outerIndex = 0;
        return {
          next(): IteratorResult<R> {
            while (true) {
              if (inner) {
                const result = inner.next();
                if (!result.done) return result;
                inner = null;
              }
              const outerResult = outer.next();
              if (outerResult.done) {
                return { done: true, value: undefined as any };
              }
              inner = selector(outerResult.value, outerIndex++)[Symbol.iterator]();
            }
          },
        };
      },
    });
  }

  /**
   * Converts the sequence to a Map using key and value selectors.
   * Eager — consumes the entire sequence.
   * Throws if duplicate keys are encountered (like .NET ToDictionary).
   */
  toMap<K, V>(
    keySelector: (item: T) => K,
    valueSelector: (item: T) => V,
  ): Map<K, V> {
    if (keySelector == null) throw new ArgumentNullError('keySelector');
    if (valueSelector == null) throw new ArgumentNullError('valueSelector');
    const map = new Map<K, V>();
    for (const item of this) {
      const key = keySelector(item);
      if (map.has(key)) {
        throw new InvalidOperationError(
          `Duplicate key: ${String(key)}`,
        );
      }
      map.set(key, valueSelector(item));
    }
    return map;
  }

  // ---- Aggregation methods (eager) ----

  /**
   * Applies an accumulator over the sequence.
   * Eager — consumes the entire sequence.
   */
  aggregate(func: (accumulator: T, item: T, index: number) => T): T;
  aggregate<A>(seed: A, func: (accumulator: A, item: T, index: number) => A): A;
  aggregate<A>(seed: A, func: (accumulator: A, item: T, index: number) => A, resultSelector: (result: A) => A): A;
  aggregate<A>(
    seedOrFunc: A | ((accumulator: T, item: T, index: number) => T),
    func?: (accumulator: A, item: T, index: number) => A,
    resultSelector?: (result: A) => A,
  ): A | T {
    if (typeof seedOrFunc === 'function') {
      // No seed — use first element as seed
      const aggFunc = seedOrFunc as (accumulator: T, item: T, index: number) => T;
      const it = this[Symbol.iterator]();
      const first = it.next();
      if (first.done) {
        throw new NoElementsError();
      }
      let acc: T = first.value;
      let index = 1;
      let result = it.next();
      while (!result.done) {
        acc = aggFunc(acc, result.value, index++);
        result = it.next();
      }
      return acc;
    }
    // With seed
    let acc: A = seedOrFunc;
    let index = 0;
    for (const item of this) {
      acc = func!(acc, item, index++);
    }
    if (resultSelector) {
      return resultSelector(acc);
    }
    return acc;
  }

  /**
   * Computes the sum of numeric values, optionally using a selector.
   * Eager — consumes the entire sequence. Returns 0 for empty sequences.
   */
  sum(selector?: (item: T, index: number) => number): number {
    let total = 0;
    if (selector == null) {
      for (const item of this) {
        total += item as unknown as number;
      }
    } else {
      let index = 0;
      for (const item of this) {
        total += selector(item, index++);
      }
    }
    return total;
  }

  /**
   * Returns the minimum value, optionally using a selector.
   * Throws on empty sequence.
   */
  min(selector?: (item: T, index: number) => number): number {
    const it = this[Symbol.iterator]();
    const first = it.next();
    if (first.done) {
      throw new NoElementsError();
    }
    let minVal: number;
    if (selector == null) {
      minVal = first.value as unknown as number;
      let result = it.next();
      while (!result.done) {
        const val = result.value as unknown as number;
        if (val < minVal) minVal = val;
        result = it.next();
      }
    } else {
      let index = 0;
      minVal = selector(first.value, index++);
      let result = it.next();
      while (!result.done) {
        const val = selector(result.value, index++);
        if (val < minVal) minVal = val;
        result = it.next();
      }
    }
    return minVal;
  }

  /**
   * Returns the maximum value, optionally using a selector.
   * Throws on empty sequence.
   */
  max(selector?: (item: T, index: number) => number): number {
    const it = this[Symbol.iterator]();
    const first = it.next();
    if (first.done) {
      throw new NoElementsError();
    }
    let maxVal: number;
    if (selector == null) {
      maxVal = first.value as unknown as number;
      let result = it.next();
      while (!result.done) {
        const val = result.value as unknown as number;
        if (val > maxVal) maxVal = val;
        result = it.next();
      }
    } else {
      let index = 0;
      maxVal = selector(first.value, index++);
      let result = it.next();
      while (!result.done) {
        const val = selector(result.value, index++);
        if (val > maxVal) maxVal = val;
        result = it.next();
      }
    }
    return maxVal;
  }

  /**
   * Computes the average of numeric values, optionally using a selector.
   * Throws on empty sequence.
   */
  average(selector?: (item: T, index: number) => number): number {
    let total = 0;
    let count = 0;
    if (selector == null) {
      for (const item of this) {
        total += item as unknown as number;
        count++;
      }
    } else {
      let index = 0;
      for (const item of this) {
        total += selector(item, index++);
        count++;
      }
    }
    if (count === 0) {
      throw new NoElementsError();
    }
    return total / count;
  }

  // ---- Terminal methods (eager) ----

  /**
   * Creates an array from the sequence.
   * Eager — consumes the entire sequence.
   */
  toArray(): T[] {
    return Array.from(this);
  }

  /**
   * Returns the sequence as a standard Array (alias for toArray).
   * Provided for .NET LINQ naming compatibility.
   * In JavaScript this returns a plain Array<T>, not a .NET List<T>.
   * Eager — consumes the entire sequence.
   */
  toList(): T[] {
    return this.toArray();
  }

  /**
   * Returns the number of elements in the sequence.
   * Optionally accepts a predicate to count only matching elements.
   * Eager — consumes the entire sequence.
   */
  count(predicate?: (item: T, index: number) => boolean): number {
    if (predicate == null) {
      let n = 0;
      for (const _ of this) {
        n++;
      }
      return n;
    }
    let n = 0;
    let index = 0;
    for (const item of this) {
      if (predicate(item, index++)) {
        n++;
      }
    }
    return n;
  }

  /**
   * Determines whether any element exists or satisfies a predicate.
   * Short-circuits on first match.
   */
  any(predicate?: (item: T, index: number) => boolean): boolean {
    if (predicate == null) {
      const it = this[Symbol.iterator]();
      return !it.next().done;
    }
    let index = 0;
    for (const item of this) {
      if (predicate(item, index++)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Determines whether all elements satisfy a predicate.
   * Short-circuits on first failure. Returns true for empty sequences.
   */
  all(predicate: (item: T, index: number) => boolean): boolean {
    if (predicate == null) {
      throw new ArgumentNullError('predicate');
    }
    let index = 0;
    for (const item of this) {
      if (!predicate(item, index++)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Returns the first element, or first matching a predicate.
   * Throws if no element is found.
   */
  first(predicate?: (item: T, index: number) => boolean): T {
    if (predicate == null) {
      const it = this[Symbol.iterator]();
      const result = it.next();
      if (result.done) {
        throw new NoElementsError();
      }
      return result.value;
    }
    let index = 0;
    for (const item of this) {
      if (predicate(item, index++)) {
        return item;
      }
    }
    throw new NoMatchError();
  }

  /**
   * Returns the first element, or first matching a predicate,
   * or a default value if none found.
   */
  firstOrDefault(defaultValue: T): T;
  firstOrDefault(predicate: (item: T, index: number) => boolean, defaultValue: T): T;
  firstOrDefault(
    predicateOrDefault: ((item: T, index: number) => boolean) | T,
    defaultValue?: T,
  ): T {
    if (typeof predicateOrDefault === 'function') {
      const predicate = predicateOrDefault as (item: T, index: number) => boolean;
      let index = 0;
      for (const item of this) {
        if (predicate(item, index++)) {
          return item;
        }
      }
      return defaultValue as T;
    }
    // No predicate — just return first or default
    const it = this[Symbol.iterator]();
    const result = it.next();
    if (result.done) {
      return predicateOrDefault as T;
    }
    return result.value;
  }

  /**
   * Returns the last element, or last matching a predicate.
   * Throws if no element is found.
   * Eager — must consume the entire sequence.
   */
  last(predicate?: (item: T, index: number) => boolean): T {
    if (predicate == null) {
      let found = false;
      let lastValue: T = undefined as unknown as T;
      for (const item of this) {
        found = true;
        lastValue = item;
      }
      if (!found) {
        throw new NoElementsError();
      }
      return lastValue;
    }
    let found = false;
    let lastValue: T = undefined as unknown as T;
    let index = 0;
    for (const item of this) {
      if (predicate(item, index++)) {
        found = true;
        lastValue = item;
      }
    }
    if (!found) {
      throw new NoMatchError();
    }
    return lastValue;
  }

  /**
   * Returns the last element, or last matching a predicate,
   * or a default value if none found.
   * Eager — must consume the entire sequence.
   */
  lastOrDefault(defaultValue: T): T;
  lastOrDefault(predicate: (item: T, index: number) => boolean, defaultValue: T): T;
  lastOrDefault(
    predicateOrDefault: ((item: T, index: number) => boolean) | T,
    defaultValue?: T,
  ): T {
    if (typeof predicateOrDefault === 'function') {
      const predicate = predicateOrDefault as (item: T, index: number) => boolean;
      let found = false;
      let lastValue: T = undefined as unknown as T;
      let index = 0;
      for (const item of this) {
        if (predicate(item, index++)) {
          found = true;
          lastValue = item;
        }
      }
      return found ? lastValue : (defaultValue as T);
    }
    // No predicate — just return last or default
    let found = false;
    let lastValue: T = undefined as unknown as T;
    for (const item of this) {
      found = true;
      lastValue = item;
    }
    return found ? lastValue : (predicateOrDefault as T);
  }

  /**
   * Returns the only element, or the only element matching a predicate.
   * Throws `NoElementsError` if the sequence is empty.
   * Throws `MoreThanOneMatchError` if more than one element matches.
   * Eager — iterates at most 2 elements for the no-predicate overload.
   */
  single(predicate?: (item: T, index: number) => boolean): T {
    if (predicate == null) {
      const it = this[Symbol.iterator]();
      const first = it.next();
      if (first.done) {
        throw new NoElementsError();
      }
      const second = it.next();
      if (!second.done) {
        throw new MoreThanOneMatchError();
      }
      return first.value;
    }
    let found = false;
    let result: T = undefined as unknown as T;
    let index = 0;
    for (const item of this) {
      if (predicate(item, index++)) {
        if (found) {
          throw new MoreThanOneMatchError();
        }
        found = true;
        result = item;
      }
    }
    if (!found) {
      throw new NoMatchError();
    }
    return result;
  }

  /**
   * Returns the only element, or the only element matching a predicate,
   * or a default value if none found.
   * Throws `MoreThanOneMatchError` if more than one element matches.
   * Eager — iterates at most 2 elements past the match.
   */
  singleOrDefault(defaultValue: T): T;
  singleOrDefault(predicate: (item: T, index: number) => boolean, defaultValue: T): T;
  singleOrDefault(
    predicateOrDefault: ((item: T, index: number) => boolean) | T,
    defaultValue?: T,
  ): T {
    if (typeof predicateOrDefault === 'function') {
      const predicate = predicateOrDefault as (item: T, index: number) => boolean;
      let found = false;
      let result: T = undefined as unknown as T;
      let index = 0;
      for (const item of this) {
        if (predicate(item, index++)) {
          if (found) {
            throw new MoreThanOneMatchError();
          }
          found = true;
          result = item;
        }
      }
      return found ? result : (defaultValue as T);
    }
    // No predicate — at most one element allowed
    const it = this[Symbol.iterator]();
    const first = it.next();
    if (first.done) {
      return predicateOrDefault as T;
    }
    const second = it.next();
    if (!second.done) {
      throw new MoreThanOneMatchError();
    }
    return first.value;
  }
}

// ---- OrderedEnumerable — returned by orderBy/orderByDescending ----

type Comparer<T> = (a: IndexedItem<T>, b: IndexedItem<T>) => number;

class OrderedEnumerable<T> extends Enumerable<T> {
  private _comparers: Comparer<T>[];

  constructor(source: Iterable<T>, comparer: Comparer<T>) {
    super(source);
    this._comparers = [comparer];
  }

  thenBy<K>(keySelector: (item: T) => K): OrderedEnumerable<T> {
    this._comparers.push(createOrderedComparer(keySelector, true));
    return this;
  }

  thenByDescending<K>(keySelector: (item: T) => K): OrderedEnumerable<T> {
    this._comparers.push(createOrderedComparer(keySelector, false));
    return this;
  }

  [Symbol.iterator](): Iterator<T> {
    const items: IndexedItem<T>[] = [];
    let index = 0;
    for (const item of this._source) {
      items.push({ index: index++, value: item });
    }
    items.sort((a, b) => {
      for (const cmp of this._comparers) {
        const result = cmp(a, b);
        if (result !== 0) return result;
      }
      return a.index - b.index;
    });
    let i = 0;
    return {
      next(): IteratorResult<T> {
        if (i < items.length) {
          return { done: false, value: items[i++].value };
        }
        return { done: true, value: undefined as any };
      },
    };
  }
}

/**
 * Grouping<K, T> — represents a group produced by groupBy.
 * Has a `key` property and is iterable.
 */
export class Grouping<K, T> extends Enumerable<T> {
  readonly key: K;

  constructor(key: K, elements: Iterable<T>) {
    super(elements);
    this.key = key;
  }
}
