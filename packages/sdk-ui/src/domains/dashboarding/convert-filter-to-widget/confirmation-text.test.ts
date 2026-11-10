import type { TFunction } from '@sisense/sdk-common';
import { describe, expect, it } from 'vitest';

import { translation as en } from '@/infra/translation/resources/en';

import { buildConfirmationText } from './confirmation-text';

// Resolves a key against the real English resources, so the tests also pin the dialog wording.
const resolveEnglish = (key: string): string => {
  let node: unknown = en;
  for (const part of key.split('.')) node = (node as Record<string, unknown>)[part];
  return String(node);
};
const t = resolveEnglish as unknown as TFunction;

const SENTENCE_START =
  'Filter Widget with the same settings cannot be configured. Adding this filter to the dashboard will';

describe('buildConfirmationText', () => {
  it('returns nothing when there is no reason to confirm', () => {
    expect(buildConfirmationText([], t)).toBeNull();
  });

  it.each([
    ['locked', 'unlock it.'],
    ['primary', 'convert it to regular filter.'],
    ['isWithin', "convert it to 'Include all' filter."],
    ['custom', "convert it to 'Include all' filter."],
    ['unsupported', "convert it to 'Include all' filter."],
  ] as const)('writes one sentence for the single reason %s', (reason, ending) => {
    expect(buildConfirmationText([reason], t)).toEqual({
      kind: 'sentence',
      sentence: `${SENTENCE_START} ${ending}`,
    });
  });

  it('writes one sentence when several reasons lead to the same change', () => {
    expect(buildConfirmationText(['isWithin', 'custom'], t)).toEqual({
      kind: 'sentence',
      sentence: `${SENTENCE_START} convert it to 'Include all' filter.`,
    });
  });

  it('lists a line per change, in the order locked, primary, include all', () => {
    expect(buildConfirmationText(['locked', 'primary', 'custom'], t)).toEqual({
      kind: 'list',
      stem: `${SENTENCE_START}:`,
      lines: ['unlock it', 'convert it to regular filter', "convert it to 'Include all' filter"],
    });
  });

  it('lists the include all change once however many reasons lead to it', () => {
    expect(buildConfirmationText(['primary', 'isWithin', 'unsupported'], t)).toEqual({
      kind: 'list',
      stem: `${SENTENCE_START}:`,
      lines: ['convert it to regular filter', "convert it to 'Include all' filter"],
    });
  });

  it('keeps the order of the changes whatever the order of the reasons', () => {
    expect(buildConfirmationText(['custom', 'locked'], t)).toMatchObject({
      lines: ['unlock it', "convert it to 'Include all' filter"],
    });
  });
});
