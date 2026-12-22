import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { ChevronGlyph, CloseSmallGlyph } from './browser-icons';
import { type BrowserListOption, BrowserListPanel, useBrowserListbox } from './browser-listbox';
import { ClearButton, focusRing } from './browser-search-box';
import type { ResolvedBrowserTheme } from './resolve-browser-theme';

/** One value of a browser filter. */
export type BrowserFilterOption<Value extends string> = BrowserListOption<Value>;

type BrowserFilterSelectProps<Value extends string> = {
  /** The filter's name: its placeholder, and the start of its text once something is picked. */
  readonly label: string;
  readonly options: readonly BrowserFilterOption<Value>[];
  readonly values: readonly Value[];
  readonly onChange: (values: Value[]) => void;
  /** Shows the picked values but lets nobody change them: the list does not open, there is no ×. */
  readonly isDisabled?: boolean;
  readonly theme: ResolvedBrowserTheme;
};

// A filter is at least this wide, and gives way down to MIN_FILTER_WIDTH before the toolbar runs out
// of room; a picked one keeps its width.
const FILTER_WIDTH_FLOOR = 128;
const MIN_FILTER_WIDTH = 104;
// Room round the label: the box's 8px sides, the 24px × and the 24px chevron, 4px apart, and air.
const FILTER_LABEL_ALLOWANCE = 72;
// A picked field keeps room before its chevron for the × over it: its 24px and the 4px gap.
const CLEAR_BUTTON_ROOM = 28;
// The × sits just before the chevron: past the field's 8px side, the 24px chevron and the 4px gap.
const CLEAR_BUTTON_RIGHT = 36;

const filterWidths = new Map<string, number>();
let measureContext: CanvasRenderingContext2D | null | undefined;

/**
 * Width of a filter: its name with a two-digit count, "Data source (99)", so the picked count always
 * shows in full and picking never moves the row.
 *
 * @param label - The filter's name.
 * @param fontFamily - The theme font the name is drawn in.
 * @returns The width in pixels.
 */
const getFilterWidth = (label: string, fontFamily: string): number => {
  const key = `${fontFamily}|${label}`;
  const known = filterWidths.get(key);
  if (known !== undefined) return known;
  const text = `${label} (99)`;
  if (measureContext === undefined) {
    measureContext =
      typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  }
  let textWidth = text.length * 7.5;
  if (measureContext) {
    measureContext.font = `13px ${fontFamily}`;
    textWidth = measureContext.measureText(text).width || textWidth;
  }
  const width = Math.max(FILTER_WIDTH_FLOOR, Math.ceil(textWidth) + FILTER_LABEL_ALLOWANCE);
  filterWidths.set(key, width);
  return width;
};

/**
 * @param options - A filter's values.
 * @param search - What is typed in its list's search.
 * @returns The values whose label holds the search, case ignored; all of them for a blank search.
 */
const matchOptions = <Value extends string>(
  options: readonly BrowserFilterOption<Value>[],
  search: string,
): readonly BrowserFilterOption<Value>[] => {
  const term = search.trim().toLowerCase();
  return term ? options.filter((option) => option.label.toLowerCase().includes(term)) : options;
};

/**
 * A browser filter, as the design draws one: a 28px field reading its name, or "Name (N)" once N
 * values are picked, that opens a list of the values to tick, with a search over them. A × at the
 * field's end clears the picks.
 *
 * @param props - The filter's name, values, picked values, change handler, whether it is locked,
 *   and the browser theme.
 * @returns The filter.
 */
export const BrowserFilterSelect = <Value extends string>(
  props: BrowserFilterSelectProps<Value>,
) => {
  const { label, options, values, onChange, isDisabled = false, theme } = props;
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const shownOptions = useMemo(() => matchOptions(options, search), [options, search]);
  // A list opens with its whole set of values again.
  const clearSearch = useCallback(() => setSearch(''), []);

  const { rootRef, triggerRef, panelRef, listbox } = useBrowserListbox<HTMLDivElement>({
    optionCount: shownOptions.length,
    isClosedOnPick: false,
    onPick: (index) => {
      const { value } = shownOptions[index];
      onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);
    },
    onClose: clearSearch,
    isDisabled,
  });

  const isPicked = values.length > 0;
  const text = isPicked ? `${label} (${values.length})` : label;
  const width = useMemo(() => getFilterWidth(label, theme.fontFamily), [label, theme.fontFamily]);
  const pickedLabels = options
    .filter((option) => values.includes(option.value))
    .map((option) => option.label)
    .join(', ');

  const toggleList = () => {
    if (isDisabled) return;
    if (listbox.isOpen) {
      listbox.close(false);
    } else {
      listbox.openAt(-1);
    }
  };

  return (
    <FilterBox
      ref={rootRef}
      // As wide as its name with a count where there is room, giving way down to its smallest before
      // the toolbar wraps; a picked filter never shrinks, so its count stays whole.
      style={
        isPicked
          ? { flex: `0 0 ${width}px`, maxWidth: width }
          : { flex: `1 1 ${MIN_FILTER_WIDTH}px`, maxWidth: width }
      }
      onBlur={listbox.handleBlur}
      onKeyDown={listbox.handleRootKeyDown}
    >
      <Trigger
        ref={triggerRef}
        {...listbox.triggerAria}
        tabIndex={0}
        aria-label={text}
        aria-disabled={isDisabled || undefined}
        title={pickedLabels || undefined}
        tokens={theme}
        isOpen={listbox.isOpen}
        isDisabled={isDisabled}
        onClick={toggleList}
        onKeyDown={(event) => {
          if (!isDisabled) listbox.handleKeyDown(event);
        }}
      >
        <TriggerText color={isPicked ? theme.primaryTextColor : theme.secondaryTextColor}>
          {text}
        </TriggerText>
        <ChevronSlot
          aria-hidden
          hoverColor={theme.hoverSurfaceColor}
          hasClearButton={isPicked && !isDisabled}
        >
          <ChevronGlyph direction={listbox.isOpen ? 'up' : 'down'} />
        </ChevronSlot>
      </Trigger>
      {listbox.isOpen && (
        <BrowserListPanel
          panelRef={panelRef}
          listbox={listbox}
          mode="multi"
          label={label}
          options={shownOptions}
          isPicked={(value) => values.includes(value)}
          search={{
            value: search,
            onChange: setSearch,
            label: t('browser.filter.search', { filter: label }),
            placeholder: t('browser.filter.searchPlaceholder'),
            noMatchesLabel: t('browser.filter.noMatches'),
          }}
          theme={theme}
        />
      )}
      {isPicked && !isDisabled && (
        // Beside the field, not inside it: a button inside a combobox would be read as part of it.
        <FilterClearButton
          type="button"
          aria-label={t('browser.filter.clear', { filter: label })}
          hoverColor={theme.hoverSurfaceColor}
          onClick={() => {
            onChange([]);
            triggerRef.current?.focus();
          }}
        >
          <CloseSmallGlyph />
        </FilterClearButton>
      )}
    </FilterBox>
  );
};

type Tokens = { tokens: ResolvedBrowserTheme };

const FilterBox = styled.div`
  position: relative;
  display: inline-flex;
  min-width: ${MIN_FILTER_WIDTH}px;
`;

const Trigger = styled.div<Tokens & { isOpen: boolean; isDisabled: boolean }>`
  display: flex;
  flex: 1;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  min-width: 0;
  height: 28px;
  padding: 2px 8px;
  border-radius: 4px;
  background-color: ${({ tokens }) => tokens.backgroundColor};
  color: ${({ tokens }) => tokens.primaryTextColor};
  font-family: ${({ tokens }) => tokens.fontFamily};
  cursor: ${({ isDisabled }) => (isDisabled ? 'default' : 'pointer')};
  opacity: ${({ isDisabled }) => (isDisabled ? 0.6 : 1)};
  outline: none;
  box-shadow: ${({ tokens, isOpen }) =>
    isOpen ? focusRing({ tokens }) : `inset 0 0 0 1px ${tokens.fieldBorderColor}`};
  transition: box-shadow 0.12s ease;

  &:focus-visible {
    box-shadow: ${focusRing};
  }
`;

const TriggerText = styled.span<{ color: string }>`
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  font-weight: 400;
  line-height: 16px;
  color: ${({ color }) => color};
  text-overflow: ellipsis;
  white-space: nowrap;
`;

// The chevron takes the round hover, without being a second hit target: the whole field opens.
const ChevronSlot = styled.span<{ hoverColor: string; hasClearButton: boolean }>`
  display: inline-flex;
  flex: 0 0 auto;
  margin-left: ${({ hasClearButton }) => (hasClearButton ? CLEAR_BUTTON_ROOM : 0)}px;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  min-height: 24px;
  border-radius: 9999px;

  &:hover {
    background: ${({ hoverColor }) => hoverColor};
  }
`;

// Over the field's end, just before its chevron.
const FilterClearButton = styled(ClearButton)`
  position: absolute;
  top: 2px;
  right: ${CLEAR_BUTTON_RIGHT}px;
`;
