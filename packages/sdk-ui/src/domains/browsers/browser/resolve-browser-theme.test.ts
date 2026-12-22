import { describe, expect, it } from 'vitest';

import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings';
import type { CompleteThemeSettingsInternal } from '@/types';

import { resolveBrowserTheme } from './resolve-browser-theme';

const baseTheme: CompleteThemeSettingsInternal = getDefaultThemeSettings();

describe('resolveBrowserTheme', () => {
  it('inherits typography and general tokens', () => {
    const theme = resolveBrowserTheme({
      ...baseTheme,
      typography: {
        ...baseTheme.typography,
        fontFamily: 'TestFont',
        secondaryTextColor: '#222222',
      },
      general: { ...baseTheme.general, brandColor: '#ffcb05' },
      widget: {
        ...baseTheme.widget,
        borderColor: '#dddddd',
        header: { ...baseTheme.widget.header, titleTextColor: '#555555' },
      },
    });

    expect(theme.fontFamily).toBe('TestFont');
    expect(theme.itemTitleColor).toBe('#555555');
    expect(theme.footerInfoTextColor).toBe('#222222');
    expect(theme.selectionAccentColor).toBe('#ffcb05');
    expect(theme.itemBorderColor).toBe('#dddddd');
  });

  it('lightens the theme divider colour for the lines inside a card', () => {
    const theme = resolveBrowserTheme({
      ...baseTheme,
      widget: {
        ...baseTheme.widget,
        header: { ...baseTheme.widget.header, dividerLineColor: '#5B6372' },
      },
    });

    expect(theme.itemDividerColor).toBe('rgba(91, 99, 114, 0.25)');
  });

  it('keeps a divider colour it cannot lighten, such as a keyword or rgb value', () => {
    const withDivider = (dividerLineColor: string) =>
      resolveBrowserTheme({
        ...baseTheme,
        widget: { ...baseTheme.widget, header: { ...baseTheme.widget.header, dividerLineColor } },
      }).itemDividerColor;

    expect(withDivider('transparent')).toBe('transparent');
    expect(withDivider('rgb(1, 2, 3)')).toBe('rgb(1, 2, 3)');
  });

  describe('list row backgrounds', () => {
    const withTextColor = (primaryTextColor: string) =>
      resolveBrowserTheme({
        ...baseTheme,
        typography: { ...baseTheme.typography, primaryTextColor },
      });

    it('tints the text colour lightly, growing from hover to selected to selected hover', () => {
      const theme = withTextColor('#5B6372');

      expect(theme.listRowHoverBackgroundColor).toBe('rgba(91, 99, 114, 0.08)');
      expect(theme.listRowSelectedBackgroundColor).toBe('rgba(91, 99, 114, 0.14)');
      expect(theme.listRowSelectedHoverBackgroundColor).toBe('rgba(91, 99, 114, 0.2)');
    });

    it('reads short hex and rgb text colours', () => {
      expect(withTextColor('#fff').listRowHoverBackgroundColor).toBe('rgba(255, 255, 255, 0.08)');
      expect(withTextColor('rgb(10, 20, 30)').listRowHoverBackgroundColor).toBe(
        'rgba(10, 20, 30, 0.08)',
      );
    });

    it('never paints a row with its own text colour when that colour cannot be parsed', () => {
      const theme = withTextColor('currentColor');

      expect(theme.listRowHoverBackgroundColor).toBe('rgba(128, 128, 128, 0.08)');
      expect(theme.listRowSelectedHoverBackgroundColor).toBe('rgba(128, 128, 128, 0.2)');
    });
  });

  it('applies browser-specific overrides when provided', () => {
    const theme = resolveBrowserTheme(baseTheme, {
      selection: { accentColor: '#def', checkmarkColor: '#999' },
    });

    expect(theme.selectionAccentColor).toBe('#def');
    expect(theme.selectionCheckmarkColor).toBe('#999');
  });

  it('falls back to the brand and primary button text colours without overrides', () => {
    const theme = resolveBrowserTheme({
      ...baseTheme,
      general: { ...baseTheme.general, brandColor: '#ffcb05', primaryButtonTextColor: '#123456' },
    });

    expect(theme.selectionAccentColor).toBe('#ffcb05');
    expect(theme.selectionCheckmarkColor).toBe('#123456');
  });

  it('rings focused items in the focus colour of the theme inputs', () => {
    const theme = resolveBrowserTheme({
      ...baseTheme,
      general: {
        ...baseTheme.general,
        popover: {
          ...baseTheme.general.popover,
          input: {
            ...baseTheme.general.popover.input,
            borderColor: { default: 'transparent', focus: '#bbbbbb', hover: 'transparent' },
          },
        },
      },
    });

    expect(theme.itemFocusOutlineColor).toBe('#bbbbbb');
  });

  describe('card frame', () => {
    const withWidgetBorder = (border: boolean) =>
      resolveBrowserTheme({
        ...baseTheme,
        typography: { ...baseTheme.typography, primaryTextColor: '#111111' },
        widget: { ...baseTheme.widget, border, borderColor: '#abcdef' },
      });

    it('draws the theme widget border when the theme has one', () => {
      expect(withWidgetBorder(true).card.borderColor).toBe('#abcdef');
    });

    it("draws the design's card line when the theme has no widget border", () => {
      expect(withWidgetBorder(false).card.borderColor).toBe('rgba(17, 17, 17, 0.15)');
    });
  });

  describe('popover', () => {
    const withBackground = (backgroundColor: string) =>
      resolveBrowserTheme({
        ...baseTheme,
        general: { ...baseTheme.general, backgroundColor },
      });

    it('opens on the page colour, with a shade and no line, on a light page', () => {
      const theme = withBackground('#ffffff');
      expect(theme.popoverBackgroundColor).toBe('#ffffff');
      expect(theme.popoverShadow).toBe('0 0 5px rgba(0, 0, 0, 0.2)');
    });

    it('lifts the panel and draws a line round it on a dark page', () => {
      const theme = withBackground('#1e1e1e');
      expect(theme.popoverBackgroundColor).not.toBe('#1e1e1e');
      expect(theme.popoverBackgroundColor).toContain('color-mix');
      expect(theme.popoverShadow).toContain('0 0 0 1px');
    });
  });
});
