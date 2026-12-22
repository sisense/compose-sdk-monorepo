import { describe, expect, it } from 'vitest';

import { isHttpResponseError, TranslatableError } from './translatable-error.js';

describe('isHttpResponseError', () => {
  it('accepts an error that carries a numeric HTTP status', () => {
    const error = new TranslatableError(
      'errors.responseError',
      { status: '503' },
      { httpStatus: 503 },
    );
    expect(isHttpResponseError(error)).toBe(true);
    expect(isHttpResponseError(Object.assign(new Error('x'), { httpStatus: 404 }))).toBe(true);
  });

  it('rejects errors without a numeric HTTP status, and non-errors', () => {
    expect(isHttpResponseError(new TranslatableError('errors.networkError'))).toBe(false);
    expect(isHttpResponseError(Object.assign(new Error('x'), { httpStatus: '404' }))).toBe(false);
    expect(isHttpResponseError(Object.assign(new Error('x'), { httpStatus: undefined }))).toBe(
      false,
    );
    expect(isHttpResponseError({ httpStatus: 404 })).toBe(false);
  });
});
