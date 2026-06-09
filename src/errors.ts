/**
 * Custom error classes for JSLinq.
 * These mirror .NET LINQ exception behavior with clear JavaScript error messages.
 */

export class InvalidOperationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidOperationError';
  }
}

export class ArgumentNullError extends Error {
  constructor(paramName: string) {
    super(`Argument cannot be null or undefined: ${paramName}`);
    this.name = 'ArgumentNullError';
  }
}

export class NoElementsError extends InvalidOperationError {
  constructor() {
    super('Sequence contains no elements.');
    this.name = 'NoElementsError';
  }
}

export class MoreThanOneMatchError extends InvalidOperationError {
  constructor() {
    super('Sequence contains more than one matching element.');
    this.name = 'MoreThanOneMatchError';
  }
}

export class NoMatchError extends InvalidOperationError {
  constructor() {
    super('Sequence contains no matching element.');
    this.name = 'NoMatchError';
  }
}

export class ArgumentOutOfRangeError extends Error {
  constructor(paramName: string) {
    super(`Argument is out of range: ${paramName}`);
    this.name = 'ArgumentOutOfRangeError';
  }
}
