import { getShadowValue, WidgetCornerRadius } from '@/domains/widgets/shared/widget-style-utils';
import { isDarkColor, toRaisedSurface, toRaisedSurfaceLine } from '@/shared/utils/color';
import type { AlignmentTypes, CompleteThemeSettingsInternal } from '@/types';

/**
 * Browser-specific colours that replace the ones derived from the theme. Each one left out keeps
 * its derived value.
 */
export type BrowserThemeOverrides = {
  /** Selection chrome, for when `general.brandColor` does not suit the browser. */
  readonly selection?: {
    /** Defaults to `general.brandColor`. */
    readonly accentColor?: string;
    /** Defaults to `general.primaryButtonTextColor`. */
    readonly checkmarkColor?: string;
  };
};

/** Browser colors and font, with every theme fallback already applied. */
export type ResolvedBrowserTheme = {
  readonly primaryTextColor: string;
  readonly secondaryTextColor: string;
  readonly brandColor: string;
  /** The one line of a search box or a field: the text colour at 15%. */
  readonly fieldBorderColor: string;
  /** The lines under the title and over the footer: lighter than a field's line. */
  readonly ruleColor: string;
  /** A hovered clear button or checkbox. */
  readonly hoverSurfaceColor: string;
  /** The panel a filter or the sort opens: the page colour, lifted a little on a dark page. */
  readonly popoverBackgroundColor: string;
  /** That panel's shade, with a line round it on a dark page, where a shade alone does not show. */
  readonly popoverShadow: string;
  /** The grey track of the view toggle, and one of its options under the pointer. */
  readonly toggleTrackColor: string;
  readonly toggleHoverColor: string;
  /**
   * A widget card's frame, drawn as the theme draws a dashboard widget (Look and Feel → Widget):
   * its border, corners, shadow, body, and title bar.
   */
  readonly card: ResolvedBrowserCardTheme;
  readonly backgroundColor: string;
  readonly footerInfoTextColor: string;
  readonly descriptionTextColor: string;
  readonly fontFamily: string;
  readonly itemBackgroundColor: string;
  readonly itemBorderColor: string;
  readonly itemDividerColor: string;
  readonly listRowHoverBackgroundColor: string;
  readonly listRowSelectedBackgroundColor: string;
  readonly listRowSelectedHoverBackgroundColor: string;
  readonly itemTitleColor: string;
  readonly itemTextColor: string;
  readonly itemFocusOutlineColor: string;
  readonly selectionAccentColor: string;
  readonly selectionCheckmarkColor: string;
  readonly itemCornerRadius: string;
};

/** A browser card's frame, from the theme's widget settings. */
export type ResolvedBrowserCardTheme = {
  /**
   * The widget border colour when the theme draws widget borders; the design's card line (a
   * field's line, the text colour at 15%) when it does not, so a card always reads as one.
   */
  readonly borderColor: string;
  /** The line round a picked card: the text colour at 45%, whatever the widget border is. */
  readonly selectedBorderColor: string;
  readonly cornerRadius: string;
  readonly shadow: string;
  /** The widget body, under the preview and the details. */
  readonly backgroundColor: string;
  readonly headerBackgroundColor: string;
  readonly titleColor: string;
  readonly titleFontSize: string;
  readonly titleAlignment: AlignmentTypes;
  /**
   * The line under the title and over the details: the widget title divider when the theme draws
   * one, the card line when it does not, as the design draws a card.
   */
  readonly dividerColor: string;
  /** The checkbox, in the title colour as the design draws it. */
  readonly checkboxColor: string;
  /** The lift of a card without a checkbox under the pointer, shaded in the text colour. */
  readonly hoverShadow: string;
};

const withBorderOpacity = (color: string, opacity: number): string => {
  if (color.startsWith('#') && color.length === 7) {
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  }
  return color;
};

/**
 * Share of the theme's header divider colour kept for the lines inside a card (under the title,
 * above the footer). The widget divider colour is a dark slate in the light theme, which reads as
 * heavy on a small card; at this share it becomes a thin, light grey (about #D6D8DB on white) and
 * still follows the theme, including dark backgrounds.
 */
const ITEM_DIVIDER_OPACITY = 0.25;

/**
 * Shares of the text colour used to tint a list row, so the row text stays readable on any theme:
 * a light grey wash on a light background, a light wash on a dark one.
 */
const LIST_ROW_HOVER_OPACITY = 0.08;
const LIST_ROW_SELECTED_OPACITY = 0.14;
const LIST_ROW_SELECTED_HOVER_OPACITY = 0.2;

/** Tint base for colours that cannot be parsed: a mid grey that works on light and dark. */
const NEUTRAL_RGB: readonly [number, number, number] = [128, 128, 128];

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB_COLOR = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i;

const parseRgb = (color: string): readonly [number, number, number] | undefined => {
  const hex = HEX_COLOR.exec(color.trim())?.[1];
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex;
    const channel = (start: number) => parseInt(full.slice(start, start + 2), 16);
    return [channel(0), channel(2), channel(4)];
  }
  const rgb = RGB_COLOR.exec(color.trim());
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : undefined;
};

/**
 * @param color - A hex or rgb() colour.
 * @param opacity - Opacity of the tint, from 0 to 1.
 * @returns The colour at that opacity, or a neutral grey at that opacity when it cannot be parsed
 * (never the colour itself, which would paint text over a fill of its own colour).
 */
const toTint = (color: string, opacity: number): string => {
  const [r, g, b] = parseRgb(color) ?? NEUTRAL_RGB;
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

/**
 * Shares of the text colour for the design's lines and fills, so they follow the theme's ink on
 * light and dark backgrounds alike: a field's line (15%), the lighter rule under the title and over
 * the footer (that line at 55%), a picked card's line (45%), a hovered control (4%), and the view
 * toggle's track (3.5%) and hovered option (8%).
 */
const FIELD_BORDER_OPACITY = 0.15;
const RULE_OPACITY = 0.0825;
const SELECTED_CARD_BORDER_OPACITY = 0.45;
const HOVER_SURFACE_OPACITY = 0.04;
const TOGGLE_TRACK_OPACITY = 0.035;
const TOGGLE_HOVER_OPACITY = 0.08;

/** The design's popover shadow: one soft, even shade round the panel. */
const POPOVER_SHADOW = '0 0 5px rgba(0, 0, 0, 0.2)';

/** The real widget header's divider colour when the theme names none (see `WidgetHeader`). */
const DEFAULT_WIDGET_DIVIDER_COLOR = '#e6e6e6';

/**
 * @param themeSettings - Complete theme settings.
 * @returns The card frame as the theme draws a dashboard widget.
 */
const resolveCardTheme = (
  themeSettings: CompleteThemeSettingsInternal,
): ResolvedBrowserCardTheme => {
  const { widget, typography } = themeSettings;
  const { header } = widget;
  const titleColor = header.titleTextColor || typography.primaryTextColor;
  // The design's card line, for a theme that draws no widget border or divider.
  const cardLine = toTint(typography.primaryTextColor, FIELD_BORDER_OPACITY);
  return {
    borderColor: widget.border ? widget.borderColor : cardLine,
    selectedBorderColor: toTint(typography.primaryTextColor, SELECTED_CARD_BORDER_OPACITY),
    cornerRadius: WidgetCornerRadius[widget.cornerRadius] || '0px',
    shadow: getShadowValue(undefined, themeSettings),
    backgroundColor: themeSettings.chart.backgroundColor,
    headerBackgroundColor: header.backgroundColor,
    titleColor,
    titleFontSize:
      typeof header.titleFontSize === 'number' ? `${header.titleFontSize}px` : header.titleFontSize,
    titleAlignment: header.titleAlignment,
    dividerColor: header.dividerLine
      ? header.dividerLineColor || DEFAULT_WIDGET_DIVIDER_COLOR
      : cardLine,
    checkboxColor: titleColor,
    hoverShadow: `0 4px 12px ${toTint(typography.primaryTextColor, 0.1)}, 0 1px 3px ${toTint(
      typography.primaryTextColor,
      0.06,
    )}`,
  };
};

const radiusMap: Record<string, string> = {
  None: '0px',
  Small: '2px',
  Medium: '4px',
  Large: '8px',
};

const resolveFocusColor = (
  inputBorderColor: string | { default: string; hover: string; focus: string },
): string => (typeof inputBorderColor === 'string' ? inputBorderColor : inputBorderColor.focus);

/**
 * Resolves browser visual tokens from the global theme, with optional browser overrides.
 *
 * @param themeSettings - Complete theme settings.
 * @param overrides - Browser-specific colours that replace the derived ones.
 * @returns The resolved browser theme.
 */
export const resolveBrowserTheme = (
  themeSettings: CompleteThemeSettingsInternal,
  overrides?: BrowserThemeOverrides,
): ResolvedBrowserTheme => {
  const { typography, general, widget } = themeSettings;
  const focusColor = resolveFocusColor(general.popover.input.borderColor);
  const titleColor = widget.header.titleTextColor || typography.primaryTextColor;

  return {
    primaryTextColor: typography.primaryTextColor,
    secondaryTextColor: typography.secondaryTextColor,
    brandColor: general.brandColor,
    fieldBorderColor: toTint(typography.primaryTextColor, FIELD_BORDER_OPACITY),
    ruleColor: toTint(typography.primaryTextColor, RULE_OPACITY),
    hoverSurfaceColor: toTint(typography.primaryTextColor, HOVER_SURFACE_OPACITY),
    popoverBackgroundColor: toRaisedSurface(general.backgroundColor),
    popoverShadow: isDarkColor(general.backgroundColor)
      ? `${POPOVER_SHADOW}, 0 0 0 1px ${toRaisedSurfaceLine(typography.primaryTextColor)}`
      : POPOVER_SHADOW,
    toggleTrackColor: toTint(typography.primaryTextColor, TOGGLE_TRACK_OPACITY),
    toggleHoverColor: toTint(typography.primaryTextColor, TOGGLE_HOVER_OPACITY),
    card: resolveCardTheme(themeSettings),
    backgroundColor: general.backgroundColor,
    footerInfoTextColor: typography.secondaryTextColor,
    descriptionTextColor: typography.secondaryTextColor,
    fontFamily: typography.fontFamily,
    itemBackgroundColor: general.backgroundColor,
    itemBorderColor: widget.borderColor,
    itemDividerColor: withBorderOpacity(widget.header.dividerLineColor, ITEM_DIVIDER_OPACITY),
    listRowHoverBackgroundColor: toTint(typography.primaryTextColor, LIST_ROW_HOVER_OPACITY),
    listRowSelectedBackgroundColor: toTint(typography.primaryTextColor, LIST_ROW_SELECTED_OPACITY),
    listRowSelectedHoverBackgroundColor: toTint(
      typography.primaryTextColor,
      LIST_ROW_SELECTED_HOVER_OPACITY,
    ),
    itemTitleColor: titleColor,
    itemTextColor: typography.primaryTextColor,
    itemFocusOutlineColor: focusColor,
    selectionAccentColor: overrides?.selection?.accentColor ?? general.brandColor,
    selectionCheckmarkColor: overrides?.selection?.checkmarkColor ?? general.primaryButtonTextColor,
    itemCornerRadius: radiusMap[widget.cornerRadius] ?? '4px',
  };
};
