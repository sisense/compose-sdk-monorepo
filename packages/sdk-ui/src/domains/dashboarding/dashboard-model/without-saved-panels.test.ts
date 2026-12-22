import { describe, expect, it } from 'vitest';

import type { WidgetDto } from '@/domains/widgets/components/widget-by-id/types';

import { withoutSavedPanels, withoutSavedPanelsInAll } from './without-saved-panels.js';

const savedOptions: NonNullable<WidgetDto['options']> = {
  dashboardFiltersMode: 'filter',
  selector: true,
};

describe('withoutSavedPanels', () => {
  it('removes only the panels snapshot', () => {
    const options = {
      filtersOptions: { applyMode: 'filter' as const },
      partialDtoOptions: {
        options: savedOptions,
        style: {},
        panels: [],
        type: 'chart/line',
      },
    };

    expect(withoutSavedPanels(options)).toEqual({
      filtersOptions: { applyMode: 'filter' },
      partialDtoOptions: { options: savedOptions, style: {} },
    });
  });

  it('removes the saved filters with the panels', () => {
    expect(
      withoutSavedPanels({
        partialDtoOptions: { options: savedOptions, filters: [] },
      }),
    ).toEqual({ partialDtoOptions: { options: savedOptions } });
  });

  it('removes the saved metadata with the panels', () => {
    expect(
      withoutSavedPanels({
        partialDtoOptions: { options: savedOptions, metadata: { drillHistory: [] } },
      }),
    ).toEqual({ partialDtoOptions: { options: savedOptions } });
  });

  it('drops a partialDtoOptions left empty', () => {
    expect(withoutSavedPanels({ partialDtoOptions: { panels: [], type: 'chart/line' } })).toEqual(
      {},
    );
  });

  it('drops the widgets left with no options, and keeps the others as they are', () => {
    const loaded = {
      filtersOptions: { applyMode: 'filter' as const },
      partialDtoOptions: { options: savedOptions },
    };

    expect(
      withoutSavedPanelsInAll({
        added: { partialDtoOptions: { panels: [], type: 'chart/line' } },
        loaded: { ...loaded, partialDtoOptions: { ...loaded.partialDtoOptions, panels: [] } },
      }),
    ).toEqual({ loaded });
  });

  it('returns options without a snapshot unchanged', () => {
    const options = { partialDtoOptions: { style: {} } };
    expect(withoutSavedPanels(options)).toBe(options);
  });
});
