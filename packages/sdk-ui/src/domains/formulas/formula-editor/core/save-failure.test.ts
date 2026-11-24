import { describe, expect, it } from 'vitest';

import { saveFailureMessage } from './save-failure';

/** As the Sisense HTTP client rejects: its message names the status, the answer's sits beside it. */
const requestError = (errorMessage: string) =>
  Object.assign(new Error('[request-error] Request failed with status 400 Bad Request.'), {
    status: '400',
    interpolationOptions: { status: '400', statusText: 'Bad Request', errorMessage },
  });

describe('saveFailureMessage', () => {
  it('says what the instance answered', () => {
    const cycle = 'Cycle detected in formula reference(s): Total Revenue,Total Revenue 2';

    expect(saveFailureMessage(requestError(cycle), 'Could not save the formula.')).toBe(cycle);
  });

  it('falls back to the error’s message when the instance answered nothing', () => {
    expect(saveFailureMessage(requestError(''), 'Could not save the formula.')).toBe(
      '[request-error] Request failed with status 400 Bad Request.',
    );
    expect(saveFailureMessage(new Error('Offline'), 'Could not save the formula.')).toBe('Offline');
  });

  it('says the fallback for a rejection that is no error', () => {
    expect(saveFailureMessage(undefined, 'Could not save the formula.')).toBe(
      'Could not save the formula.',
    );
  });
});
