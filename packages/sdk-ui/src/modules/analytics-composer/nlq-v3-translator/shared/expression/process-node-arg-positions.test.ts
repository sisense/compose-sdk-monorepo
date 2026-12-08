import { type Filter, isMembersFilter, type Measure } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import {
  MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
} from '../../../__mocks__/mock-data-sources.js';
import type { Arg } from '../../types.js';
import { createSchemaIndex } from '../utils/schema-index.js';
import { processNode } from './process-node.js';

const context = {
  dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  schemaIndex: createSchemaIndex(MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE),
  pathPrefix: '',
};
const run = (fn: string, ...args: Arg[]) => processNode({ data: { function: fn, args }, context });

// An omitted optional argument used to be dropped, shifting the arguments after it left.
describe('processNode keeps argument positions around an omitted optional argument', () => {
  it('keeps a config after an omitted relative-date anchor', () => {
    const filter = run('filterFactory.dateRelativeTo', 'DM.Commerce.Date.Months', 0, 6, undefined, {
      disabled: true,
    }) as Filter;
    expect(filter.config.disabled).toBe(true);
  });

  it('keeps a format after an omitted measure name', () => {
    const measure = run(
      'measureFactory.sum',
      'DM.Commerce.Revenue',
      undefined,
      '#,#.00',
    ) as Measure;
    expect(measure.name).not.toBe('#,#.00');
    expect(measure.getFormat()).toBe('#,#.00');
  });

  it('treats a null optional argument the same way', () => {
    const filter = run('filterFactory.dateRelativeTo', 'DM.Commerce.Date.Months', 0, 6, null, {
      disabled: true,
    }) as Filter;
    expect(filter.config.disabled).toBe(true);
  });

  it('still accepts a trailing omitted optional argument', () => {
    const filter = run(
      'filterFactory.members',
      'DM.Country.Country',
      ['Canada'],
      undefined,
    ) as Filter;
    expect(isMembersFilter(filter) && filter.members).toEqual(['Canada']);
  });
});
