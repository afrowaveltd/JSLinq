# JSLinq Documentation

## Table of Contents

- [Overview](#overview)
- [Installation](#installation)
- [Core Concepts](#core-concepts)
- [API Reference](#api-reference)
- [Differences from .NET LINQ](#differences-from-net-linq)
- [Browser Compatibility Tester](#browser-compatibility-tester)
- [Compatibility Notes](#compatibility-notes)

## Overview

JSLinq is a JavaScript library that brings LINQ-style query operations to JavaScript. It supports lazy evaluation for query operations (where, select, take, skip, etc.) and eager evaluation for terminal operations (toArray, count, first, etc.).

## Installation

### npm (modern ESM)

```bash
npm install @afrowave/jslinq
```

```js
import { JSLinq } from '@afrowave/jslinq';
```

### Browser (compatibility build)

Download `jslinq.js` from the dist/compat folder and include it in your HTML:

```html
<script src="jslinq.js"></script>
```

## Core Concepts

### Lazy vs Eager Evaluation

- **Lazy operations** (where, select, take, skip, takeWhile, skipWhile, concat, append, prepend, defaultIfEmpty, distinct, union, intersect, except) return a new Enumerable without iterating the source. Evaluation happens only when a terminal operation is called.
- **Eager operations** (toArray, count, first, last, single, singleOrDefault, any, all, contains, elementAt, elementAtOrDefault, aggregate, sum, min, max, average, toMap, groupBy) consume the sequence and produce a concrete result.
- **Buffered operations** (orderBy, orderByDescending, reverse) buffer the entire sequence into memory to produce sorted/reversed output, but yield lazily thereafter.

### Enumerable

The `Enumerable` class wraps an iterable and provides chainable query methods. Create one with `JSLinq.from(iterable)`.

## API Reference

### Static Methods (on JSLinq)

#### `JSLinq.from(source)`
Wraps an iterable (Array, Set, Map, generator, etc.) into an Enumerable.
```js
JSLinq.from([1, 2, 3])
JSLinq.from(new Set(['a', 'b']))
JSLinq.from(someGenerator())
```

#### `JSLinq.empty()`
Returns an empty sequence.
```js
JSLinq.empty() // empty Enumerable
```

#### `JSLinq.range(start, count)`
Generates `count` integers starting from `start`. Throws if count < 0.
```js
JSLinq.range(0, 5).toArray()   // [0, 1, 2, 3, 4]
JSLinq.range(10, 3).toArray()  // [10, 11, 12]
```

#### `JSLinq.repeat(value, count)`
Repeats a value `count` times. Throws if count < 0.
```js
JSLinq.repeat('x', 3).toArray()  // ['x', 'x', 'x']
```

---

### Query Methods (Lazy — return Enumerable)

#### `where(predicate)`
Filters elements. Predicate receives `(item, index)`.
```js
JSLinq.from([1, 2, 3, 4]).where(x => x > 2).toArray()  // [3, 4]
```

#### `select(selector)`
Projects each element. Selector receives `(item, index)`.
```js
JSLinq.from([1, 2, 3]).select(x => x * 10).toArray()  // [10, 20, 30]
```

#### `selectMany(selector)`
Projects and flattens. Selector receives `(item, index)` and must return an iterable.
```js
JSLinq.from([[1, 2], [3]]).selectMany(x => x).toArray()  // [1, 2, 3]
```

#### `take(count)`
Returns first `count` elements. Throws if count < 0.
```js
JSLinq.from([1, 2, 3, 4]).take(2).toArray()  // [1, 2]
```

#### `skip(count)`
Skips first `count` elements. Throws if count < 0.
```js
JSLinq.from([1, 2, 3, 4]).skip(2).toArray()  // [3, 4]
```

#### `takeWhile(predicate)`
Takes elements while predicate is true. Stops on first failure.
```js
JSLinq.from([1, 2, 3, 4]).takeWhile(x => x < 3).toArray()  // [1, 2]
```

#### `skipWhile(predicate)`
Skips while predicate is true, yields the rest.
```js
JSLinq.from([1, 2, 3, 4]).skipWhile(x => x < 3).toArray()  // [3, 4]
```

#### `orderBy(keySelector)`
Sorts ascending by key. Supports `thenBy`/`thenByDescending` for secondary sorting. Stable sort.
```js
JSLinq.from([3, 1, 2]).orderBy(x => x).toArray()  // [1, 2, 3]
```

#### `orderByDescending(keySelector)`
Sorts descending by key. Supports `thenBy`/`thenByDescending`.
```js
JSLinq.from([3, 1, 2]).orderByDescending(x => x).toArray()  // [3, 2, 1]
```

#### `thenBy(keySelector)` (only on OrderedEnumerable)
Secondary ascending sort.
```js
items.orderBy(x => x.a).thenBy(x => x.b)
```

#### `thenByDescending(keySelector)` (only on OrderedEnumerable)
Secondary descending sort.
```js
items.orderBy(x => x.a).thenByDescending(x => x.b)
```

#### `concat(other)`
Concatenates two sequences.
```js
JSLinq.from([1, 2]).concat([3, 4]).toArray()  // [1, 2, 3, 4]
```

#### `append(element)`
Appends a single element.
```js
JSLinq.from([1, 2]).append(3).toArray()  // [1, 2, 3]
```

#### `prepend(element)`
Prepends a single element.
```js
JSLinq.from([2, 3]).prepend(1).toArray()  // [1, 2, 3]
```

#### `reverse()`
Reverses the sequence (buffers all elements).
```js
JSLinq.from([1, 2, 3]).reverse().toArray()  // [3, 2, 1]
```

#### `distinct(keySelector?)`
Returns distinct elements. Optional key selector for objects.
```js
JSLinq.from([1, 2, 2, 3]).distinct().toArray()  // [1, 2, 3]
```

#### `union(other, keySelector?)`
Set union of two sequences (distinct elements from both).
```js
JSLinq.from([1, 2]).union([2, 3]).toArray()  // [1, 2, 3]
```

#### `intersect(other, keySelector?)`
Set intersection (elements in both).
```js
JSLinq.from([1, 2, 3]).intersect([2, 3, 4]).toArray()  // [2, 3]
```

#### `except(other, keySelector?)`
Set difference (in first but not second).
```js
JSLinq.from([1, 2, 3]).except([2]).toArray()  // [1, 3]
```

#### `defaultIfEmpty(defaultValue)`
Returns the default value if the sequence is empty.
```js
JSLinq.from([]).defaultIfEmpty(42).toArray()  // [42]
```

---

### Terminal Methods (Eager — produce a value)

#### `toArray()`
Converts the sequence to an Array.
```js
JSLinq.from([1, 2, 3]).toArray()  // [1, 2, 3]
```

#### `toList()`
Alias for `toArray()`. Provided for .NET LINQ naming compatibility.
In JavaScript this returns a plain `Array<T>`, not a .NET `List<T>`.
```js
JSLinq.from([1, 2, 3]).toList()  // [1, 2, 3]
```

#### `count(predicate?)`
Counts elements (optionally matching a predicate).
```js
JSLinq.from([1, 2, 3]).count()           // 3
JSLinq.from([1, 2, 3]).count(x => x > 1) // 2
```

#### `any(predicate?)`
True if any element exists (or matches).
```js
JSLinq.from([1, 2]).any()           // true
JSLinq.from([1, 2]).any(x => x > 5) // false
```

#### `all(predicate)`
True if all elements match. Vacuous truth for empty.
```js
JSLinq.from([2, 4]).all(x => x % 2 === 0) // true
JSLinq.from([]).all(x => false)           // true (vacuous)
```

#### `first(predicate?)`
Returns first element. Throws `NoElementsError`/`NoMatchError` if not found.
```js
JSLinq.from([1, 2]).first()           // 1
JSLinq.from([1, 2]).first(x => x > 1) // 2
JSLinq.from([]).first()               // throws NoElementsError
```

#### `firstOrDefault(default)` / `firstOrDefault(predicate, default)`
Returns first element or default value.
```js
JSLinq.from([]).firstOrDefault(99)             // 99
JSLinq.from([1, 2]).firstOrDefault(x => x > 5, 99) // 99
```

#### `last(predicate?)`
Returns last element. Throws if not found.
```js
JSLinq.from([1, 2, 3]).last()  // 3
```

#### `lastOrDefault(default)` / `lastOrDefault(predicate, default)`
Returns last element or default value.
```js
JSLinq.from([]).lastOrDefault(99)  // 99
```

#### `single(predicate?)`
Returns the only element, or the only element matching a predicate.
Throws `NoElementsError` if empty, `MoreThanOneMatchError` if more than one matches.
```js
JSLinq.from([42]).single()              // 42
JSLinq.from([1, 2, 3]).single(x => x === 2) // 2
JSLinq.from([1, 2]).single()            // throws MoreThanOneMatchError
```

#### `singleOrDefault(default)` / `singleOrDefault(predicate, default)`
Returns the only element or default. Throws `MoreThanOneMatchError` if more than one matches.
```js
JSLinq.from([]).singleOrDefault(99)            // 99
JSLinq.from([1]).singleOrDefault(x => x > 5, 99) // 99
```

#### `elementAt(index)`
Returns element at index. Throws `ArgumentOutOfRangeError` if out of range.
```js
JSLinq.from([10, 20, 30]).elementAt(1)  // 20
```

#### `elementAtOrDefault(index, default)`
Returns element at index, or default.
```js
JSLinq.from([10, 20]).elementAtOrDefault(5, 99)  // 99
```

#### `contains(value)`
True if value exists (uses strict equality `===`).
```js
JSLinq.from([1, 2, 3]).contains(2)  // true
```

#### `aggregate(func)` / `aggregate(seed, func)` / `aggregate(seed, func, resultSelector)`
Applies an accumulator. Throws `NoElementsError` on empty without seed.
```js
JSLinq.from([1, 2, 3]).aggregate(0, (acc, x) => acc + x)  // 6
JSLinq.from(['a', 'b']).aggregate((acc, x) => acc + x)    // 'ab'
```

#### `sum(selector?)`
Sum of values. Returns 0 for empty.
```js
JSLinq.from([1, 2, 3]).sum()  // 6
```

#### `min(selector?)`
Minimum value. Throws `NoElementsError` on empty.
```js
JSLinq.from([3, 1, 2]).min()  // 1
```

#### `max(selector?)`
Maximum value. Throws `NoElementsError` on empty.
```js
JSLinq.from([3, 1, 2]).max()  // 3
```

#### `average(selector?)`
Average value. Throws `NoElementsError` on empty.
```js
JSLinq.from([1, 2, 3]).average()  // 2
```

#### `groupBy(keySelector, elementSelector?)`
Groups by key. Returns a sequence of `Grouping<K, T>` objects with a `key` property.
```js
const groups = items.groupBy(x => x.cat).toArray();
groups.forEach(g => console.log(g.key, g.toArray()));
```

#### `toMap(keySelector, valueSelector)`
Creates a Map. Throws `InvalidOperationError` on duplicate keys.
```js
const map = items.toMap(x => x.id, x => x.name);
```

---

### Error Classes

| Error | When |
|-------|------|
| `ArgumentNullError` | null/undefined passed to a required parameter |
| `ArgumentOutOfRangeError` | negative count/index, index beyond sequence |
| `NoElementsError` | `first()` / `last()` on empty sequence |
| `NoMatchError` | `first(pred)` / `last(pred)` with no match |
| `InvalidOperationError` | duplicate keys in `toMap()` |

## Differences from .NET LINQ

- JavaScript does not have extension methods; methods are called directly on the Enumerable object.
- No `IEqualityComparer<T>` — set operations use `Set` internally (SameValueZero for dedup). An optional `keySelector` parameter is supported for `distinct`, `union`, `intersect`, and `except`.
- `contains` uses strict equality (`===`), while `distinct`/`union`/`intersect`/`except` use `Set.has()` (SameValueZero). This means `NaN` is not equal to `NaN` via `contains` but is treated as duplicate by set operations.
- `toMap` is equivalent to `ToDictionary`. Duplicate keys throw `InvalidOperationError`.
- All methods use camelCase for parameters but preserve .NET LINQ method names (e.g., `where`, `select`).
- TypeScript generics provide type safety at compile time; no runtime type enforcement.
- `min`/`max` use `<` and `>` operators for comparison, which differs from .NET's `Comparer<T>.Default`. For mixed-type sequences, string coercion may produce unexpected results.
- `sum`/`min`/`max`/`average` accept any `Enumerable<T>` regardless of `T`; calling them on non-numeric sequences produces `NaN` or throws. Use `select(Number)` to convert first.
- The browser compatibility build is a single IIFE file exposed as `window.JSLinq`. It is not a CJS module and cannot be `require()`d. This package is ESM-only for npm consumers.

## Browser Compatibility Tester

After cloning the repository and running:

```bash
npm install
npm run build
```

open:

```text
examples/compatibility/index.html
```

in the browser you want to test.

The page runs small runtime checks against the generated browser bundle and reports
which JSLinq methods work in that browser.

## Compatibility Notes

- The modern build targets ES2020+ environments (Node.js 14+, modern browsers).
- The compatibility build is transpiled via Babel for older browsers (including IE11). It is bundled into a single IIFE file exposing `window.JSLinq`.
- No polyfills are included.
