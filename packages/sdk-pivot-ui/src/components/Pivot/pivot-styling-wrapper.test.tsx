import { render } from '@testing-library/react';

import { PivotStylingWrapper } from './PivotStylingWrapper';

/** The selector the pivot's own stylesheet sets the cell text size with (`styles/main.scss`). */
const PIVOT_STYLESHEET_SELECTOR = 'body .sisense-pivot__multi-grid .table-grid__content';

/** Selectors a host theme, loaded after the pivot, colors the grid and its cells with. */
const HOST_THEME_GRID_SELECTOR = '.theme-scope .table-grid';
const HOST_THEME_CELL_SELECTOR = '.theme-scope .table-grid__row > .table-grid__cell';

const CELL_SELECTOR_END = '.table-grid__row > .table-grid__cell';

/**
 * CSS specificity as a comparable number: ids, then classes, attributes and pseudo-classes, then
 * elements. Enough for the plain selectors here; jsdom does not apply specificity itself, so the
 * cascade cannot be read from `getComputedStyle`.
 */
const specificity = (selector: string): number => {
  const ids = (selector.match(/#[\w-]+/g) ?? []).length;
  const classes = (selector.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) ?? []).length;
  const elements = selector
    .replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|::?[\w-]+/g, ' ')
    .split(/[\s>+~]+/)
    .filter(Boolean).length;
  return ids * 10000 + classes * 100 + elements;
};

/** A selector with single spaces around its `>` combinators, however the CSSOM spelled it. */
const normalizeSelector = (selector: string): string => selector.trim().replace(/\s*>\s*/g, ' > ');

/**
 * Renders the wrapper and returns the rules emotion generated for it, as normalized selectors with
 * their declarations. The stylesheet outlives a test, so rules are kept to the rendered class.
 */
const renderRules = (props: Parameters<typeof PivotStylingWrapper>[0] = {}) => {
  const { container } = render(<PivotStylingWrapper {...props} />);
  const ownClass = `.${(container.firstElementChild as HTMLElement).classList[0]}`;
  return (
    Array.from(document.styleSheets)
      .flatMap((sheet) => Array.from(sheet.cssRules))
      // jsdom's rule objects are not instances of the window's CSSStyleRule class.
      .filter((rule): rule is CSSStyleRule => 'selectorText' in rule)
      .flatMap((rule) =>
        rule.selectorText
          .split(',')
          .map(normalizeSelector)
          .filter((selector) => selector.startsWith(ownClass))
          .map((selector) => ({ selector, style: rule.style })),
      )
  );
};

/** The selectors among the rules that set a CSS property to the given value. */
const selectorsSetting = (
  rules: ReturnType<typeof renderRules>,
  property: string,
  value: string,
): string[] =>
  rules
    .filter(({ style }) => style.getPropertyValue(property) === value)
    .map(({ selector }) => selector);

describe('PivotStylingWrapper', () => {
  it("sets the cell text size with a selector that wins over the pivot's own stylesheet", () => {
    const selectors = selectorsSetting(renderRules({ fontSize: 16 }), 'font-size', '16px');

    expect(selectors).toHaveLength(1);
    expect(selectors[0]).toMatch(/\.table-grid__content$/);
    expect(specificity(selectors[0])).toBeGreaterThan(specificity(PIVOT_STYLESHEET_SELECTOR));
  });

  it('sets the line height with the text size', () => {
    const rule = renderRules({ fontSize: 20 }).find(
      ({ style }) => style.getPropertyValue('font-size') === '20px',
    );

    expect(rule?.style.getPropertyValue('line-height')).toBe('24px');
  });

  it('keeps the line height at 16px or more for a small text size', () => {
    const rule = renderRules({ fontSize: 10 }).find(
      ({ style }) => style.getPropertyValue('font-size') === '10px',
    );

    expect(rule?.style.getPropertyValue('line-height')).toBe('16px');
  });

  it('sets no text size when none is given', () => {
    const rules = renderRules();

    expect(rules.filter(({ style }) => style.getPropertyValue('font-size') !== '')).toEqual([]);
  });

  it('sets the text color with a selector that wins over a host theme', () => {
    const selectors = selectorsSetting(renderRules({ textColor: '#b3261e' }), 'color', '#b3261e');

    expect(selectors).toHaveLength(1);
    expect(selectors[0].endsWith(CELL_SELECTOR_END)).toBe(true);
    expect(specificity(selectors[0])).toBeGreaterThan(specificity(HOST_THEME_CELL_SELECTOR));
  });

  it('sets the background with selectors that win over a host theme', () => {
    const selectors = selectorsSetting(
      renderRules({ backgroundColor: '#fff8e1' }),
      'background-color',
      '#fff8e1',
    );
    const gridSelector = selectors.find((selector) => selector.endsWith('.table-grid'));

    expect(selectors).toHaveLength(2);
    expect(specificity(gridSelector ?? '')).toBeGreaterThan(specificity(HOST_THEME_GRID_SELECTOR));
  });

  describe('alternating fills', () => {
    const ROWS_COLOR = '#aa0000';
    const COLUMNS_COLOR = '#00aa00';
    const SHARED_COLOR = '#0000aa';
    const fillOptions = { alternatingRows: true, alternatingColumns: true };

    it('fills odd rows and even columns with the color of their own axis', () => {
      const rules = renderRules({
        fillOptions,
        fillColor: SHARED_COLOR,
        alternatingRowsFillColor: ROWS_COLOR,
        alternatingColumnsFillColor: COLUMNS_COLOR,
      });

      expect(selectorsSetting(rules, 'background-color', ROWS_COLOR)).toHaveLength(4);
      expect(selectorsSetting(rules, 'background-color', COLUMNS_COLOR)).toHaveLength(2);
      expect(selectorsSetting(rules, 'background-color', SHARED_COLOR)).toEqual([]);
    });

    it('falls back to the shared fill color for an axis without its own', () => {
      const rules = renderRules({ fillOptions, fillColor: SHARED_COLOR });

      expect(selectorsSetting(rules, 'background-color', SHARED_COLOR)).toHaveLength(6);
    });
  });

  it('leaves the colors to a host theme when none is given', () => {
    const rules = renderRules();
    const cellColorSelectors = rules
      .filter(({ style }) => style.getPropertyValue('color') !== '')
      .map(({ selector }) => selector)
      .filter((selector) => selector.endsWith(CELL_SELECTOR_END));

    expect(cellColorSelectors).toHaveLength(1);
    expect(specificity(cellColorSelectors[0])).toBe(specificity(HOST_THEME_CELL_SELECTOR));
    expect(rules.filter(({ style }) => style.getPropertyValue('background-color') !== '')).toEqual(
      [],
    );
  });
});
