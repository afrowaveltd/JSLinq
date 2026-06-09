/**
 * JSLinq — main entry point.
 *
 * Usage:
 *   import { JSLinq } from 'jslinq';
 *   JSLinq.from([1,2,3]).where(x => x > 1).select(x => x * 2).toArray();
 */

import { Enumerable, Grouping } from './enumerable.js';
import { ArgumentOutOfRangeError } from './errors.js';

export const JSLinq = {
  /**
   * Wraps an iterable (array, Set, Map, generator, etc.) into an Enumerable
   * for chaining LINQ-style query operations.
   */
  from<T>(source: Iterable<T>): Enumerable<T> {
    return new Enumerable<T>(source);
  },

  /**
   * Returns an empty sequence of the given type.
   */
  empty<T>(): Enumerable<T> {
    return new Enumerable<T>([]);
  },

  /**
   * Generates a sequence of integers from `start` to `start + count - 1`.
   * Returns `count` elements. Throws if count is negative.
   */
  range(start: number, count: number): Enumerable<number> {
    if (count < 0) {
      throw new ArgumentOutOfRangeError('count');
    }
    return new Enumerable<number>({
      [Symbol.iterator](): Iterator<number> {
        let current = start;
        let remaining = count;
        return {
          next(): IteratorResult<number> {
            if (remaining <= 0) {
              return { done: true, value: undefined as any };
            }
            const value = current;
            current++;
            remaining--;
            return { done: false, value };
          },
        };
      },
    });
  },

  /**
   * Generates a sequence that repeats a value `count` times.
   * Throws if count is negative.
   */
  repeat<T>(value: T, count: number): Enumerable<T> {
    if (count < 0) {
      throw new ArgumentOutOfRangeError('count');
    }
    return new Enumerable<T>({
      [Symbol.iterator](): Iterator<T> {
        let remaining = count;
        return {
          next(): IteratorResult<T> {
            if (remaining <= 0) {
              return { done: true, value: undefined as any };
            }
            remaining--;
            return { done: false, value };
          },
        };
      },
    });
  },
};

export { Enumerable, Grouping } from './enumerable.js';
export * from './errors.js';
