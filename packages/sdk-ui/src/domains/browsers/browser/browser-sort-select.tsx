import styled from '@emotion/styled';

import { SortGlyph } from './browser-icons';
import { type BrowserListOption, BrowserListPanel, useBrowserListbox } from './browser-listbox';
import { BROWSER_TOOLBAR_NARROW_ATTR } from './browser-toolbar';
import { useBrowserTheme } from './hooks/use-browser-theme';
import type { ResolvedBrowserTheme } from './resolve-browser-theme';

type BrowserSortSelectProps<Key extends string> = {
  /** The offered orders, in list order; `isAfterSeparator` starts a group. */
  readonly options: readonly BrowserListOption<Key>[];
  /** The order in use. It may be one the list does not offer, set from a column header. */
  readonly value: Key;
  /** What the control reads for the order in use; defaults to that order's label in the list. */
  readonly valueLabel?: string;
  /** Picks an order; the owner turns its order round when the current one is picked again. */
  readonly onChange: (key: Key) => void;
  /** The control's accessible name, and the start of its tooltip. */
  readonly label: string;
};

/**
 * The browser's sort, as the design draws it: a quiet 28px text button with the order's name and
 * the sort glyph, opening a list with one pick, its check on the current order. Groups of orders
 * are split by a divider.
 *
 * @param props - The offered orders, the order in use, a change handler and the control's name.
 * @returns The sort control.
 */
export const BrowserSortSelect = <Key extends string>(props: BrowserSortSelectProps<Key>) => {
  const { options, value, valueLabel, onChange, label: sortLabel } = props;
  const theme = useBrowserTheme();

  const currentIndex = options.findIndex((option) => option.value === value);
  const currentLabel = valueLabel ?? options[currentIndex]?.label ?? value;

  const { rootRef, triggerRef, panelRef, listbox } = useBrowserListbox<HTMLButtonElement>({
    optionCount: options.length,
    isClosedOnPick: true,
    onPick: (index) => onChange(options[index].value),
  });

  return (
    <SortBox ref={rootRef} onBlur={listbox.handleBlur} onKeyDown={listbox.handleRootKeyDown}>
      <SortButton
        ref={triggerRef}
        type="button"
        {...listbox.triggerAria}
        aria-label={`${sortLabel}: ${currentLabel}`}
        title={`${sortLabel}: ${currentLabel}`}
        tokens={theme}
        isOpen={listbox.isOpen}
        onClick={() =>
          listbox.isOpen ? listbox.close(false) : listbox.openAt(Math.max(currentIndex, 0))
        }
        onKeyDown={(event) =>
          listbox.handleKeyDown(event, { startIndex: Math.max(currentIndex, 0) })
        }
      >
        <SortValue aria-hidden>{currentLabel}</SortValue>
        <SortGlyph />
      </SortButton>
      {listbox.isOpen && (
        <BrowserListPanel
          panelRef={panelRef}
          listbox={listbox}
          mode="single"
          label={sortLabel}
          options={options}
          isPicked={(key) => key === value}
          theme={theme}
        />
      )}
    </SortBox>
  );
};

type Tokens = { tokens: ResolvedBrowserTheme };

const SortBox = styled.div`
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
`;

// The design's text button, Medium: 28px high, 8px sides, the glyph 8px after the words, and the
// soft fill under the pointer or while its list is open.
const SortButton = styled.button<Tokens & { isOpen: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  height: 28px;
  padding: 4px 8px;
  border: 0;
  border-radius: 4px;
  background: ${({ tokens, isOpen }) => (isOpen ? tokens.hoverSurfaceColor : 'transparent')};
  color: ${({ tokens }) => tokens.primaryTextColor};
  font-family: ${({ tokens }) => tokens.fontFamily};
  cursor: pointer;
  outline: none;
  user-select: none;

  &:hover {
    background: ${({ tokens }) => tokens.hoverSurfaceColor};
  }

  &:focus-visible {
    box-shadow: ${({ tokens }) =>
      `0 0 0 1px ${tokens.backgroundColor}, 0 0 0 3px ${tokens.brandColor}`};
  }

  & > svg {
    flex: 0 0 auto;
  }
`;

// On a narrow toolbar the sort keeps only its glyph; the order stays in its name and its tooltip.
const SortValue = styled.span`
  font-size: 13px;
  font-weight: 400;
  line-height: 16px;
  white-space: nowrap;

  [${BROWSER_TOOLBAR_NARROW_ATTR}] & {
    display: none;
  }
`;
