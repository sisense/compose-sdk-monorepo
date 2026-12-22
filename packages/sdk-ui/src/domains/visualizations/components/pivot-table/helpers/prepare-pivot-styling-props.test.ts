import type {
  CompleteThemeSettingsInternal,
  PivotTableStyleOptions,
  PivotTableWidgetStyleOptions,
} from '@/types';

import { preparePivotStylingProps } from './prepare-pivot-styling-props';

describe('preparePivotStylingProps', () => {
  it('should return correct props when styleOptions and themeSettings are provided', () => {
    const styleOptions: PivotTableStyleOptions = {
      alternatingRowsColor: true,
      alternatingColumnsColor: true,
      headersColor: true,
      membersColor: true,
      totalsColor: true,
      rowHeight: 40,
      isAutoHeight: true,
    };
    const themeSettings = {
      chart: {
        backgroundColor: 'green',
        textColor: 'red',
      },
      typography: {
        fontFamily: 'Arial',
      },
    } as CompleteThemeSettingsInternal;
    const result = preparePivotStylingProps(styleOptions, themeSettings);
    expect(result).toEqual({
      fontFamily: 'Arial',
      textColor: 'red',
      backgroundColor: 'green',
      borderColor: '#cbced7',
      fillColor: 'rgba(25, 153, 25, 1)',
      additionalFillColor: 'rgba(37, 165, 37, 1)',
      fillOptions: {
        alternatingRows: true,
        alternatingColumns: true,
        columnsHeaders: true,
        rowMembers: true,
        totals: true,
      },
      rowHeight: 40,
      isAutoHeight: true,
      selectionColor: '#ffff9c',
    });
  });

  it('keeps a background the color parser cannot read, without derived fill colors', () => {
    const props = preparePivotStylingProps({ tableBackgroundColor: 'var(--pivot-background)' });

    expect(props.backgroundColor).toBe('var(--pivot-background)');
    expect(props.fillColor).toBeUndefined();
    expect(props.additionalFillColor).toBeUndefined();
  });

  it('should return default props when no styleOptions and themeSettings are provided', () => {
    const result = preparePivotStylingProps();
    expect(result).toEqual({
      fontFamily: undefined,
      textColor: undefined,
      backgroundColor: undefined,
      borderColor: '#cbced7',
      fillColor: undefined,
      additionalFillColor: undefined,
      fillOptions: {
        alternatingRows: undefined,
        alternatingColumns: undefined,
        columnsHeaders: undefined,
        rowMembers: undefined,
        totals: undefined,
      },
      rowHeight: undefined,
      isAutoHeight: false,
      selectionColor: '#ffff9c',
    });
  });

  describe('whole-widget style', () => {
    const themeSettings = {
      typography: { fontFamily: 'Theme Font' },
      chart: { textColor: 'red', backgroundColor: 'green' },
    } as unknown as CompleteThemeSettingsInternal;

    it('lets the style options win over the theme for font, text color and background', () => {
      const result = preparePivotStylingProps(
        {
          fontFamily: 'Widget Font',
          fontSize: 18,
          textColor: '#111111',
          tableBackgroundColor: '#ffffff',
        },
        themeSettings,
      );
      expect(result).toMatchObject({
        fontFamily: 'Widget Font',
        fontSize: 18,
        textColor: '#111111',
        backgroundColor: '#ffffff',
      });
    });

    it('falls back to the theme when the style options set nothing', () => {
      const result = preparePivotStylingProps({}, themeSettings);
      expect(result).toMatchObject({
        fontFamily: 'Theme Font',
        fontSize: undefined,
        textColor: 'red',
        backgroundColor: 'green',
      });
    });

    it('derives the fill colors from the widget background, not the theme one', () => {
      const fromWidget = preparePivotStylingProps({ tableBackgroundColor: 'green' });
      const fromTheme = preparePivotStylingProps({}, themeSettings);
      expect(fromWidget.fillColor).toBe(fromTheme.fillColor);
      expect(
        preparePivotStylingProps({ tableBackgroundColor: '#ffffff' }, themeSettings).fillColor,
      ).not.toBe(fromTheme.fillColor);
    });

    it('keeps the theme background and its fills when the table background is empty', () => {
      const darkTheme = {
        chart: { textColor: '#ffffff', backgroundColor: '#1e1e1e' },
      } as unknown as CompleteThemeSettingsInternal;
      const fromTheme = preparePivotStylingProps({}, darkTheme);

      const result = preparePivotStylingProps({ tableBackgroundColor: '' }, darkTheme);

      expect(result.backgroundColor).toBe('#1e1e1e');
      expect(result.fillColor).toBe(fromTheme.fillColor);
      expect(result.fillColor).toBeDefined();
      expect(result.additionalFillColor).toBe(fromTheme.additionalFillColor);
    });

    it('ignores the widget container background', () => {
      const withContainerBackground: PivotTableWidgetStyleOptions = { backgroundColor: '#ff0000' };
      const result = preparePivotStylingProps(withContainerBackground, themeSettings);
      expect(result.backgroundColor).toBe('green');
    });

    it('turns on only the alternating fill whose color is set', () => {
      const result = preparePivotStylingProps({ alternatingRowsFillColor: '#eeeeee' });
      expect(result.alternatingRowsFillColor).toBe('#eeeeee');
      expect(result.alternatingColumnsFillColor).toBeUndefined();
      expect(result.fillOptions.alternatingRows).toBe(true);
      expect(result.fillOptions.alternatingColumns).toBeUndefined();
    });

    it('turns an alternating fill on when only its color is set', () => {
      const result = preparePivotStylingProps({
        alternatingRowsFillColor: '#eeeeee',
        alternatingColumnsFillColor: '#dddddd',
      });
      expect(result).toMatchObject({
        alternatingRowsFillColor: '#eeeeee',
        alternatingColumnsFillColor: '#dddddd',
        fillOptions: { alternatingRows: true, alternatingColumns: true },
      });
    });

    it('keeps an alternating fill off when its switch is false, whatever its color', () => {
      const result = preparePivotStylingProps({
        alternatingRowsColor: false,
        alternatingRowsFillColor: '#eeeeee',
      });
      expect(result.fillOptions.alternatingRows).toBe(false);
    });

    it('leaves an alternating fill unset when neither its switch nor its color is set', () => {
      expect(preparePivotStylingProps({}).fillOptions.alternatingRows).toBeUndefined();
    });
  });
});
