import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings';
import type { CompleteThemeSettingsInternal } from '@/types';

import { getHeaderFilterColors } from './header-filter-colors';

const theme = (
  overrides: {
    chart?: Partial<CompleteThemeSettingsInternal['chart']>;
    typography?: Partial<CompleteThemeSettingsInternal['typography']>;
    general?: Partial<CompleteThemeSettingsInternal['general']>;
  } = {},
): CompleteThemeSettingsInternal => {
  const base = getDefaultThemeSettings();
  return {
    ...base,
    chart: { ...base.chart, ...overrides.chart },
    typography: { ...base.typography, ...overrides.typography },
    general: { ...base.general, ...overrides.general },
  };
};

describe('getHeaderFilterColors', () => {
  it('draws the default theme in its secondary text color, and filtered in its brand color', () => {
    expect(getHeaderFilterColors(theme(), {})).toEqual({
      icon: '#70747D',
      activeFill: '#ffcb05',
      // the brand yellow reads at 1.6:1 on white: the primary text color outlines it
      activeStroke: '#5B6372',
    });
  });

  it('outlines a filtered button in the brand color when it reads on the header', () => {
    const colors = getHeaderFilterColors(theme({ general: { brandColor: '#1d4ed8' } }), {});

    expect(colors.activeFill).toBe('#1d4ed8');
    expect(colors.activeStroke).toBe('#1d4ed8');
  });

  it('falls back to the text color when the secondary text color does not read on the header', () => {
    const colors = getHeaderFilterColors(
      theme({
        chart: { backgroundColor: '#1f2937', textColor: '#f9fafb' },
        typography: { secondaryTextColor: '#374151', primaryTextColor: '#4b5563' },
      }),
      {},
    );

    expect(colors.icon).toBe('#f9fafb');
    // the default brand yellow reads on the dark background
    expect(colors.activeStroke).toBe('#ffcb05');
  });

  it('checks the header fill too when the headers are colored', () => {
    const colored = getHeaderFilterColors(
      theme({
        chart: { backgroundColor: '#ffffff' },
        typography: { secondaryTextColor: '#949494' },
      }),
      { headersColor: true },
    );
    const plain = getHeaderFilterColors(
      theme({
        chart: { backgroundColor: '#ffffff' },
        typography: { secondaryTextColor: '#949494' },
      }),
      {},
    );

    // #949494 reads at 3.03:1 on white, but at 2.76:1 on the header fill, rgba(244, 244, 244, 1)
    expect(plain.icon).toBe('#949494');
    expect(colored.icon).toBe('#5B6372');
  });

  it('keeps a color whose contrast cannot be measured', () => {
    const colors = getHeaderFilterColors(
      theme({ typography: { secondaryTextColor: 'var(--muted-text)' } }),
      {},
    );

    expect(colors.icon).toBe('var(--muted-text)');
  });

  it('measures a color given as rgb()', () => {
    const colors = getHeaderFilterColors(
      theme({ typography: { secondaryTextColor: 'rgb(230, 230, 230)' } }),
      {},
    );

    expect(colors.icon).toBe('#5B6372');
  });
});
