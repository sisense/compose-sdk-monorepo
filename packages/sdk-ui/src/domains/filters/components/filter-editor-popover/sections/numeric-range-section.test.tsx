/** @vitest-environment jsdom */
import { filterFactory } from '@sisense/sdk-data';
import { screen } from '@testing-library/react';

import { setup, setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';

import { NumericRangeSection } from './numeric-range-section.js';

setupI18nMock();

const includeAllFilter = filterFactory.members(DM.Commerce.Revenue, []);
const betweenFilter = filterFactory.between(DM.Commerce.Revenue, 10, 20);

const getFrom = () => screen.getByLabelText<HTMLInputElement>('From');
const getTo = () => screen.getByLabelText<HTMLInputElement>('To');

describe('NumericRangeSection', () => {
  const onChange = vi.fn();

  const sectionTree = (
    filter: typeof includeAllFilter | typeof betweenFilter,
    defaultFrom?: number,
    defaultTo?: number,
  ) => (
    <NumericRangeSection
      filter={filter}
      selected={true}
      defaultFrom={defaultFrom}
      defaultTo={defaultTo}
      onChange={onChange}
    />
  );

  beforeEach(() => {
    onChange.mockClear();
  });

  it('should show the bounds of a between filter', () => {
    setup(sectionTree(betweenFilter, 1, 100));

    expect(getFrom()).toHaveValue('10');
    expect(getTo()).toHaveValue('20');
  });

  it('should fill the empty inputs with the defaults it starts with', () => {
    setup(sectionTree(includeAllFilter, 1, 100));

    expect(getFrom()).toHaveValue('1');
    expect(getTo()).toHaveValue('100');
  });

  it('should fill the empty inputs with defaults that arrive later', () => {
    const { rerender } = setup(sectionTree(includeAllFilter));
    expect(getFrom()).toHaveValue('');
    expect(getTo()).toHaveValue('');

    rerender(sectionTree(includeAllFilter, 1, 100));

    expect(getFrom()).toHaveValue('1');
    expect(getTo()).toHaveValue('100');
  });

  it('should keep a typed value when the defaults change, and refill only an emptied input', async () => {
    const { user, rerender } = setup(sectionTree(includeAllFilter, 1, 100));
    await user.clear(getFrom());
    await user.type(getFrom(), '5');
    await user.clear(getTo());

    rerender(sectionTree(includeAllFilter, 2, 200));

    expect(getFrom()).toHaveValue('5');
    expect(getTo()).toHaveValue('200');
  });

  it('should not report a filter when only the defaults fill the inputs', () => {
    const { rerender } = setup(sectionTree(includeAllFilter));

    rerender(sectionTree(includeAllFilter, 1, 100));

    expect(onChange).not.toHaveBeenCalled();
  });
});
