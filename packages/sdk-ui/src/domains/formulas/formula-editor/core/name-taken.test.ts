import type { TFunction } from '@sisense/sdk-common';
import { describe, expect, it } from 'vitest';

import { copyName } from './name-taken';

describe('copyName', () => {
  it('names the first copy Copy of, and numbers the next ones (1), (2)…, as the Formulas page does', () => {
    expect(copyName('Cost', ['Cost'], 200)).toBe('Copy of Cost');
    expect(copyName('Cost', ['Cost', 'Copy of Cost'], 200)).toBe('Copy of Cost (1)');
    expect(copyName('Cost', ['Copy of Cost', 'Copy of Cost (1)'], 200)).toBe('Copy of Cost (2)');
  });

  it('takes the first free name, as the Formulas page does', () => {
    expect(copyName('Cost', ['Copy of Cost (1)'], 200)).toBe('Copy of Cost');
  });

  it('counts a name taken in another case as taken', () => {
    expect(copyName('Cost', ['COPY OF cost'], 200)).toBe('Copy of Cost (1)');
  });

  it('shortens the name, never the words around it, to stay within the limit', () => {
    const long = 'x'.repeat(200);

    expect(copyName(long, [], 200)).toBe(`Copy of ${'x'.repeat(192)}`);
    expect(copyName(long, [`Copy of ${'x'.repeat(192)}`], 200)).toBe(
      `Copy of ${'x'.repeat(188)} (1)`,
    );
  });

  it('looks on when the shortened unnumbered name is the same as the first numbered one', () => {
    const name = `${'x'.repeat(188)} (1)${'x'.repeat(8)}`;

    expect(copyName(name, [`Copy of ${'x'.repeat(188)} (1)`], 200)).toBe(
      `Copy of ${'x'.repeat(188)} (2)`,
    );
  });

  it('never leaves half a surrogate pair when it shortens the name', () => {
    expect(copyName(`${'x'.repeat(191)}😀tail`, [], 200)).toBe(`Copy of ${'x'.repeat(191)}`);
  });

  it('stops looking when a translation names every copy alike, so the save refuses the name', () => {
    const noNumber = ((_key: string, options: { name: string }) =>
      `Copy of ${options.name}`) as unknown as TFunction;

    expect(copyName('Cost', ['Copy of Cost'], 200, noNumber)).toBe('Copy of Cost');
  });
});
