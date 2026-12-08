import { describe, expect, it } from 'vitest';

import { failureMessage, instanceReason } from './failure-message';

/** As the Sisense HTTP client rejects: its message names the status, the answer's sits beside it. */
const requestError = (errorMessage: string) =>
  Object.assign(new Error('[request-error] Request failed with status 400 Bad Request.'), {
    status: '400',
    interpolationOptions: { status: '400', statusText: 'Bad Request', errorMessage },
  });

describe('failureMessage', () => {
  it('says what the instance answered', () => {
    const cycle = 'Cycle detected in formula reference(s): Total Revenue,Total Revenue 2';

    expect(failureMessage(requestError(cycle), 'Could not save the formula.')).toBe(cycle);
  });

  it('falls back to the error’s message when the instance answered nothing', () => {
    expect(failureMessage(requestError(''), 'Could not save the formula.')).toBe(
      '[request-error] Request failed with status 400 Bad Request.',
    );
    expect(failureMessage(new Error('Offline'), 'Could not save the formula.')).toBe('Offline');
  });

  it('says the fallback for a rejection that is no error', () => {
    expect(failureMessage(undefined, 'Could not save the formula.')).toBe(
      'Could not save the formula.',
    );
  });
});

describe('instanceReason', () => {
  it('is the answer the instance sent, beside a status or as the query client’s message', () => {
    expect(instanceReason(requestError('COVAR is not supported'))).toBe('COVAR is not supported');
    expect(instanceReason(new Error('COVAR is not supported'))).toBe('COVAR is not supported');
  });

  it('is nothing for the client’s own words: a bare status, a network failure', () => {
    expect(instanceReason(requestError(''))).toBeUndefined();
    const offline = Object.assign(new Error('Network error'), {
      interpolationOptions: { ns: 'x' },
    });
    expect(instanceReason(offline)).toBeUndefined();
    expect(instanceReason(undefined)).toBeUndefined();
  });

  it('is nothing for the client’s own failures: a TypeError, an aborted request', () => {
    expect(
      instanceReason(new TypeError("Cannot read properties of undefined (reading 'rows')")),
    ).toBeUndefined();
    expect(
      instanceReason(
        Object.assign(new Error('The operation was aborted.'), { name: 'AbortError' }),
      ),
    ).toBeUndefined();
  });
});
