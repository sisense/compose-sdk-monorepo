import type { ReactNode } from 'react';

import { render, renderHook, screen } from '@testing-library/react';

import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings';
import { ThemeContext } from '@/infra/contexts/theme-provider/theme-context';
import { toColor } from '@/shared/utils/color';

import { FormulaEditor, StepDialog } from './components/formula-editor';
import { buildFormulaEditorThemeVars, isDarkColor, useFormulaEditorThemeVars } from './theme-vars';
import { tokens } from './tokens';

type Theme = ReturnType<typeof getDefaultThemeSettings>;

/** The SDK's light default with the given general and typography settings on top. */
const themeWith = ({
  general = {},
  typography = {},
  dark = false,
}: {
  general?: Partial<Theme['general']>;
  typography?: Partial<Theme['typography']>;
  dark?: boolean;
}): Theme => {
  const base = getDefaultThemeSettings(dark);
  return {
    ...base,
    general: { ...base.general, ...general },
    typography: { ...base.typography, ...typography },
  };
};

const varsOf = (theme: Theme) => buildFormulaEditorThemeVars(theme) as Record<string, string>;

/** A CSS colour as sRGB channels and alpha, each 0–1, read by the colour library, not by the code under test. */
const rgba = (css: string): [number, number, number, number] => {
  const c = toColor(css);
  const alpha = Number(c.alpha);
  return [
    Number(c.srgb[0]),
    Number(c.srgb[1]),
    Number(c.srgb[2]),
    Number.isFinite(alpha) ? alpha : 1,
  ];
};
const over = (top: string, under: string) => {
  const [t, u] = [rgba(top), rgba(under)];
  // Unrounded, so a pair just under 4.5:1 is not rounded over it.
  const c = [0, 1, 2].map((i) => (t[i] * t[3] + u[i] * (1 - t[3])) * 255);
  return `rgb(${c.join(', ')})`;
};
const luminance = (css: string) => {
  const [r, g, b] = rgba(css)
    .slice(0, 3)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG contrast of a text colour on an opaque fill. */
const contrastOf = (ink: string, fill: string) => {
  const [a, b] = [luminance(over(ink, fill)), luminance(fill)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

/** What a token resolves to under the given custom properties: the property, or its design value. */
const resolve = (token: string, vars: Record<string, string>) => {
  const match = /^var\((--csdk-fe-[a-z0-9-]+), (.+)\)$/.exec(token);
  return match ? vars[match[1]] ?? match[2] : token;
};

describe('buildFormulaEditorThemeVars', () => {
  it('takes the brand from the public brand fields', () => {
    const vars = varsOf(
      themeWith({
        general: {
          brandColor: '#0055FF',
          primaryButtonHoverColor: '#0044CC',
          primaryButtonTextColor: '#FFFFFF',
        },
        typography: { fontFamily: '"Lato",sans-serif' },
      }),
    );

    expect(vars['--csdk-fe-brand']).toBe('#0055FF');
    expect(vars['--csdk-fe-brand-hover']).toBe('#0044CC');
    expect(vars['--csdk-fe-on-brand']).toBe('#FFFFFF');
    expect(vars['--csdk-fe-font']).toBe('"Lato",sans-serif');
  });

  it("falls back to the primary button's settings for a brand field that does not parse", () => {
    const vars = varsOf(
      themeWith({
        general: {
          brandColor: 'not a colour',
          buttons: {
            ...getDefaultThemeSettings().general.buttons,
            primary: {
              backgroundColor: { default: '#94F5F0', hover: '#1ACDD3', focus: '#1ACDD3' },
              textColor: '#2C2E32',
            },
          },
        },
      }),
    );

    expect(vars['--csdk-fe-brand']).toBe('#94F5F0');
  });

  it("paints the secondary buttons with the theme's cancel button", () => {
    const vars = varsOf(
      themeWith({
        general: {
          buttons: {
            ...getDefaultThemeSettings().general.buttons,
            cancel: {
              backgroundColor: { default: '#E0E0E0', hover: '#D0D0D0', focus: '#D0D0D0' },
              textColor: '#111111',
            },
          },
        },
      }),
    );

    expect(vars['--csdk-fe-secondary']).toBe('#E0E0E0');
    expect(vars['--csdk-fe-on-secondary']).toBe('#111111');
  });

  it('derives the brand tints from the brand, blended into the surface', () => {
    const light = varsOf(themeWith({ general: { brandColor: '#FFCB05' } }));
    const dark = varsOf(themeWith({ dark: true }));

    // On white, a tint is the brand thinned into white: 12% of #FFCB05.
    expect(light['--csdk-fe-brand-50']).toBe('#fff9e1');
    // On a dark surface the tints stay dark, so light text still reads on them.
    expect(luminance(dark['--csdk-fe-brand-25'])).toBeLessThan(0.05);
    expect(luminance(dark['--csdk-fe-brand-200'])).toBeLessThan(0.2);
  });

  it('maps the typography and a light page onto the text, link and surface tokens', () => {
    const vars = varsOf(
      themeWith({
        typography: {
          primaryTextColor: '#202124',
          secondaryTextColor: '#6B6F76',
          hyperlinkColor: '#0055CC',
          hyperlinkHoverColor: '#003F99',
        },
        general: { backgroundColor: '#FAFAF7' },
      }),
    );

    expect(vars['--csdk-fe-text']).toBe('#202124');
    expect(vars['--csdk-fe-text-secondary']).toBe('#6B6F76');
    expect(vars['--csdk-fe-link']).toBe('#0055CC');
    expect(vars['--csdk-fe-link-hover']).toBe('#003F99');
    // A light page is the dialog's surface as it is, and the code keeps its light palette.
    expect(vars['--csdk-fe-bg']).toBe('#FAFAF7');
    expect(vars['--csdk-fe-surface']).toBe('#FAFAF7');
    expect(vars['--csdk-fe-chip-text']).toBe('#5b2de8');
  });

  it('keeps the design status colours on a light surface', () => {
    const vars = varsOf(getDefaultThemeSettings());

    [
      '--csdk-fe-negative',
      '--csdk-fe-negative-bg',
      '--csdk-fe-warning-bg',
      '--csdk-fe-positive-text',
      '--csdk-fe-veil',
    ].forEach((name) => expect(vars[name]).toBeUndefined());
  });

  it('lifts the surface off a dark page, and takes the dark code and status colours', () => {
    const dark = getDefaultThemeSettings(true);

    const vars = varsOf(dark);

    expect(vars['--csdk-fe-text']).toBe(dark.typography.primaryTextColor);
    // 10% white into #16161C.
    expect(vars['--csdk-fe-bg']).toBe('#2d2d33');
    expect(vars['--csdk-fe-surface']).toBe('#2d2d33');
    // The pale ink of the dark code palette, lifted just enough to read on its chip.
    expect(luminance(vars['--csdk-fe-chip-text'])).toBeGreaterThan(luminance('#BBA8FF'));
    expect(luminance(vars['--csdk-fe-negative-bg'])).toBeLessThan(0.08);
    expect(luminance(vars['--csdk-fe-warning-bg'])).toBeLessThan(0.08);
    // The veil dims with the dark surface itself, not with a light grey.
    expect(rgba(vars['--csdk-fe-veil'])[3]).toBeCloseTo(0.68);
    expect(luminance(over(vars['--csdk-fe-veil'], '#ffffff'))).toBeLessThan(0.5);
    // A tint into transparent keeps its colour and only thins it, as CSS color-mix() does: the
    // hover lifts with the text's own colour, and the veil dims with the surface's.
    const text = rgba(dark.typography.primaryTextColor);
    const hover = rgba(vars['--csdk-fe-hover']);
    [0, 1, 2].forEach((i) => expect(hover[i]).toBeCloseTo(text[i], 2));
    expect(hover[3]).toBeCloseTo(text[3] * 0.07, 2);
    const [veil, surface] = [rgba(vars['--csdk-fe-veil']), rgba(vars['--csdk-fe-surface'])];
    [0, 1, 2].forEach((i) => expect(veil[i]).toBeCloseTo(surface[i], 2));
  });

  it.each([
    ['a colour name it does not know', 'blu'],
    ['an empty value', ''],
    ['no value', undefined],
  ])('keeps the design values for a text colour given as %s', (_, value) => {
    const vars = varsOf(themeWith({ typography: { primaryTextColor: value as string } }));

    [
      '--csdk-fe-text',
      '--csdk-fe-border',
      '--csdk-fe-bg-sunken',
      '--csdk-fe-hover',
      '--csdk-fe-icon',
    ].forEach((name) => expect(vars[name]).toBeUndefined());
    // What does not come from the text colour still follows the theme.
    expect(vars['--csdk-fe-brand']).toBe('#ffcb05');
    expect(Object.values(vars).join(' ')).not.toMatch(/blu|NaN|undefined/);
  });

  it('sets a light text on a dark page whose text colour does not parse, so its tints follow', () => {
    const vars = varsOf(themeWith({ dark: true, typography: { primaryTextColor: 'blu' } }));

    expect(contrastOf(vars['--csdk-fe-text'], vars['--csdk-fe-surface'])).toBeGreaterThan(4.5);
    // The scrollbar's hover thumb is a tint of that text, so it shows on the dark surface.
    expect(vars['--csdk-fe-scroll-hover']).toBeDefined();
  });

  it('fits that light text to a mid-grey page, which counts as dark but does not carry white', () => {
    const vars = varsOf(
      themeWith({
        general: { backgroundColor: '#999999' },
        typography: { primaryTextColor: 'blu' },
      }),
    );

    expect(contrastOf(vars['--csdk-fe-text'], vars['--csdk-fe-surface'])).toBeGreaterThan(4.5);
  });

  it('rejects a hex colour of a length CSS does not read', () => {
    const cancelWith = (backgroundColor: string) =>
      varsOf(
        themeWith({
          general: {
            buttons: {
              ...getDefaultThemeSettings().general.buttons,
              cancel: {
                backgroundColor: { default: backgroundColor, hover: '#000', focus: '#000' },
                textColor: '#2C2E32',
              },
            },
          },
        }),
      )['--csdk-fe-secondary'];

    expect(cancelWith('#1234567')).toBeUndefined();
    expect(cancelWith('#12345')).toBeUndefined();
    ['#ccc', '#cccc', '#cccccc', '#ccccccff'].forEach((color) =>
      expect(cancelWith(color)).toBe(color),
    );
  });

  it('draws a translucent page as it paints over white, opaque', () => {
    const vars = varsOf(themeWith({ general: { backgroundColor: 'rgba(0, 0, 0, 0.5)' } }));

    expect(rgba(vars['--csdk-fe-surface'])[3]).toBe(1);
    // 10% white into #808080.
    expect(vars['--csdk-fe-surface']).toBe('#8c8c8c');
  });

  describe('every text reads on its fill, at 4.5:1 or more', () => {
    const PALETTES: Record<string, Theme> = {
      'the light default': getDefaultThemeSettings(),
      'the dark default': getDefaultThemeSettings(true),
      'a dark brand with the default button ink': themeWith({
        general: { brandColor: '#1B3A8C', primaryButtonHoverColor: '#142C6B' },
      }),
      'a light brand with white button ink': themeWith({
        general: { brandColor: '#BDF0FF', primaryButtonTextColor: '#FFFFFF' },
      }),
      'a mid-grey page': themeWith({
        general: { backgroundColor: '#5A5F69' },
        typography: { primaryTextColor: '#FFFFFF', secondaryTextColor: '#D5D8DE' },
      }),
      'a dark page with a text colour that does not parse': themeWith({
        dark: true,
        typography: { primaryTextColor: 'blu' },
      }),
    };
    // Each text token and the fill it sits on, where the editor draws one on the other.
    const BUTTON_PAIRS: [string, string, string][] = [
      ['the primary buttons', tokens.brandText, tokens.brand],
      ['the secondary buttons', tokens.secondaryText, tokens.secondaryFill],
    ];
    // Where the theme sets only one of a button's fill and ink, CSS shows the design's other one.
    const BUTTON_PALETTES: Record<string, Theme> = {
      'black button fills with inks that do not parse': themeWith({
        general: {
          brandColor: '#000000',
          primaryButtonTextColor: 'blu',
          buttons: {
            ...getDefaultThemeSettings().general.buttons,
            primary: { backgroundColor: '#000000', textColor: 'blu' },
            cancel: {
              backgroundColor: { default: '#000000', hover: '#000000', focus: '#000000' },
              textColor: 'blu',
            },
          },
        },
      }),
      'white button inks on fills that do not parse': themeWith({
        general: {
          brandColor: 'blu',
          primaryButtonTextColor: '#FFFFFF',
          buttons: {
            ...getDefaultThemeSettings().general.buttons,
            primary: { backgroundColor: 'blu', textColor: '#FFFFFF' },
            cancel: {
              backgroundColor: { default: 'blu', hover: 'blu', focus: 'blu' },
              textColor: '#FFFFFF',
            },
          },
        },
      }),
    };
    const PAIRS: [string, string, string][] = [
      ...BUTTON_PAIRS,
      ['the AI label on the brand tint', tokens.brand800, tokens.brand25],
      ['the explanation on the brand tint', tokens.textPrimary, tokens.brand25],
      ['Explain, on', tokens.textPrimary, tokens.brand50],
      ['the tertiary text', tokens.textTertiary, tokens.bgSubtle],
      ['a refused action', tokens.textPrimary, tokens.negativeBg],
      ['the red error line', tokens.negative, tokens.negativeBg],
      ["Delete's note", tokens.textPrimary, tokens.warningBg],
      ['a column chip on a read-only field', tokens.syntaxField, `over:${tokens.chipBg}`],
      [
        'a shared formula chip on a read-only field',
        tokens.sharedChipText,
        `over:${tokens.sharedChipBg}`,
      ],
    ];

    describe.each(Object.entries(PALETTES))('under %s', (_, theme) => {
      const vars = varsOf(theme);
      const surface = resolve(tokens.bgPrimary, vars);
      const sunken = over(resolve(tokens.bgSunken, vars), surface);

      it.each(PAIRS)('%s', (__, ink, fill) => {
        const solidFill = fill.startsWith('over:')
          ? over(resolve(fill.slice(5), vars), sunken)
          : over(resolve(fill, vars), surface);

        expect(contrastOf(resolve(ink, vars), solidFill)).toBeGreaterThanOrEqual(4.5);
      });
    });

    describe.each(Object.entries(BUTTON_PALETTES))('under %s', (_, theme) => {
      const vars = varsOf(theme);
      const surface = resolve(tokens.bgPrimary, vars);

      it.each(BUTTON_PAIRS)('%s', (__, ink, fill) => {
        expect(
          contrastOf(resolve(ink, vars), over(resolve(fill, vars), surface)),
        ).toBeGreaterThanOrEqual(4.5);
      });
    });

    it('the tertiary text, on the design fill CSS shows for a text colour that does not parse', () => {
      const vars = varsOf(
        themeWith({ typography: { primaryTextColor: 'blu', secondaryTextColor: '#757575' } }),
      );

      expect(
        contrastOf(resolve(tokens.textTertiary, vars), resolve(tokens.bgSubtle, vars)),
      ).toBeGreaterThanOrEqual(4.5);
    });

    it('the explanation, under a grey text that only just reads on white and a black brand', () => {
      const vars = varsOf(
        themeWith({
          general: { brandColor: '#000000' },
          typography: { primaryTextColor: '#767676' },
        }),
      );

      expect(
        contrastOf(resolve(tokens.textPrimary, vars), resolve(tokens.brand25, vars)),
      ).toBeGreaterThanOrEqual(4.5);
    });
  });

  it('leaves a text colour that already reads as the theme set it', () => {
    const vars = varsOf(
      themeWith({ general: { brandColor: '#0055FF', primaryButtonTextColor: '#FFFFFF' } }),
    );

    expect(vars['--csdk-fe-on-brand']).toBe('#FFFFFF');
  });
});

describe('useFormulaEditorThemeVars', () => {
  it('follows the theme in context', () => {
    const themeSettings = themeWith({ general: { brandColor: '#00AA88' } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ThemeContext.Provider value={{ themeSettings }}>{children}</ThemeContext.Provider>
    );

    const { result } = renderHook(() => useFormulaEditorThemeVars(), { wrapper });

    expect((result.current as Record<string, string>)['--csdk-fe-brand']).toBe('#00AA88');
  });

  it("follows the SDK's default theme when the host sets none, as the SDK's other components do", () => {
    const { result } = renderHook(() => useFormulaEditorThemeVars());

    expect((result.current as Record<string, string>)['--csdk-fe-brand']).toBe(
      getDefaultThemeSettings().general.brandColor,
    );
  });
});

describe('isDarkColor', () => {
  it('reads a dark background however the theme writes it', () => {
    ['#111', '#1f2329', 'black', 'hsl(220 15% 12%)', '#000000ff', 'rgb(10.5, 20, 30)'].forEach(
      (color) => expect(isDarkColor(color)).toBe(true),
    );
  });

  it('reads a light, a see-through or an unreadable one as light', () => {
    [
      '#fff',
      'white',
      'hsl(0 0% 96%)',
      'transparent',
      'rgba(0, 0, 0, 0.1)',
      // CSS reads a fourth comma-separated argument of rgb() as alpha.
      'rgb(0, 0, 0, 0.1)',
      'not a colour',
    ].forEach((color) => expect(isDarkColor(color)).toBe(false));
  });

  it('draws the line at 40% luminance: a mid grey is dark, a light grey is not', () => {
    expect(isDarkColor('#666666')).toBe(true);
    expect(isDarkColor('#bbbbbb')).toBe(false);
  });
});

describe('the dialogs under a host theme', () => {
  const hostTheme = themeWith({ general: { brandColor: '#00AA88' } });
  const renderInTheme = (ui: ReactNode) =>
    render(
      <ThemeContext.Provider value={{ themeSettings: hostTheme }}>{ui}</ThemeContext.Provider>,
    );
  // The backdrop carries the theme, for the dialog and for everything that floats over it.
  const brandOnBackdrop = () =>
    screen.getByRole('dialog').parentElement?.style.getPropertyValue('--csdk-fe-brand');

  it('carry it on the editor’s backdrop', () => {
    renderInTheme(<FormulaEditor open columns={[]} />);

    expect(brandOnBackdrop()).toBe('#00AA88');
  });

  it('carry it on the backdrop of a step with no formula yet', () => {
    renderInTheme(
      <StepDialog title="Create formula" onClose={() => {}}>
        Setup
      </StepDialog>,
    );

    expect(brandOnBackdrop()).toBe('#00AA88');
  });
});

describe('themed tokens', () => {
  it('read the custom property and fall back to the design value', () => {
    expect(tokens.brand).toBe('var(--csdk-fe-brand, #94F5F0)');
    expect(tokens.secondaryFill).toBe('var(--csdk-fe-secondary, #DFE0E2)');
    expect(tokens.fontUi).toMatch(/^var\(--csdk-fe-font, 'Open Sans'/);
  });
});
