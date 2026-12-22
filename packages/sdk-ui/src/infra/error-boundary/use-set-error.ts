import { useState } from 'react';

/**
 * Returns a setter that rethrows the given error during render, so the nearest error boundary
 * catches errors raised outside of render (e.g. in async callbacks).
 *
 * @returns Setter of the error to throw.
 */
export const useSetError = () => {
  const [error, setError] = useState<Error>();
  if (error) {
    throw error;
  }

  return setError;
};
