import {
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import styled from '@emotion/styled';

import { CheckboxIcon, CheckGlyph, SearchGlyph } from './browser-icons';
import type { ResolvedBrowserTheme } from './resolve-browser-theme';

/** One entry of a browser list: a filter's value or one of the sort's orders. */
export type BrowserListOption<Value extends string> = {
  readonly value: Value;
  readonly label: string;
  /** Draws a divider over the entry, splitting the list into groups. */
  readonly isAfterSeparator?: boolean;
};

// Ids for the lists, one per control (React 17 has no useId).
let nextListId = 0;

/**
 * @param element - Where a list opens from.
 * @returns The right edge, in viewport pixels, past which the list would be cut off: that of the
 * nearest ancestor that clips its overflow, or the window's.
 */
const getClipRight = (element: HTMLElement | null): number => {
  for (let node = element?.parentElement ?? null; node; node = node.parentElement) {
    if (getComputedStyle(node).overflowX !== 'visible') {
      return node.getBoundingClientRect().right;
    }
  }
  return window.innerWidth;
};

type UseBrowserListboxOptions = {
  /** How many entries the list shows. */
  readonly optionCount: number;
  /** Picks the entry at an index of those shown, by click or by key. */
  readonly onPick: (index: number) => void;
  /** Whether a pick closes the list and gives the focus back to the control (a single pick). */
  readonly isClosedOnPick: boolean;
  /** Fires whenever the list closes, however it closes. */
  readonly onClose?: () => void;
  /** Whether the control is locked: its list closes and nothing can be picked from it. */
  readonly isDisabled?: boolean;
};

/** How a key press reaches the list. */
type ListKeyOptions = {
  /** The entry the arrows start from when the key opens the list. */
  readonly startIndex?: number;
  /** The press comes from a text field (the list's search), where Space types a space. */
  readonly isFromTextField?: boolean;
};

/**
 * The open state, keys and placement of a control that opens a browser list: the arrows move
 * through the entries, Enter (or Space, outside a text field) picks one, Escape closes the list and
 * gives the focus back to the control; the list closes when the focus or a press goes outside the
 * control, and hangs from the control's right edge where it would otherwise be cut off.
 *
 * @param options - The entry count, the pick handler, whether a pick closes the list, and what to
 *   do when it closes.
 * @returns Refs for the control's root, its trigger and its list, and apart from them the list's
 *   state and handlers, which the control reads while rendering.
 */
export const useBrowserListbox = <Trigger extends HTMLElement>(
  options: UseBrowserListboxOptions,
) => {
  const { optionCount, onPick, isClosedOnPick, onClose, isDisabled = false } = options;
  const [listId] = useState(() => `browser-list-${(nextListId += 1)}`);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<Trigger>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [requestedActiveIndex, setActiveIndex] = useState(-1);
  // The active entry follows the list as its search narrows it: it never points past its end.
  const activeIndex = Math.min(requestedActiveIndex, optionCount - 1);
  const [isAlignedToEnd, setIsAlignedToEnd] = useState(false);

  // A control locked while its list is open closes the list, set straight back during the render.
  if (isDisabled && isOpen) {
    setIsOpen(false);
    setActiveIndex(-1);
    onClose?.();
  }

  const close = useCallback(
    (shouldRefocus: boolean) => {
      setIsOpen(false);
      setActiveIndex(-1);
      onClose?.();
      if (shouldRefocus) triggerRef.current?.focus();
    },
    [onClose],
  );

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!isOpen || !panel) {
      setIsAlignedToEnd(false);
      return;
    }
    setIsAlignedToEnd(panel.getBoundingClientRect().right > getClipRight(rootRef.current));
  }, [isOpen]);

  // A press anywhere outside the control closes its list.
  useEffect(() => {
    if (!isOpen) return undefined;
    const handlePointerDown = (event: PointerEvent) => {
      // The event target of a pointer event is always a node.
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen, close]);

  const openAt = (index: number) => {
    setIsOpen(true);
    setActiveIndex(index);
  };

  const pick = (index: number) => {
    if (isDisabled) return;
    onPick(index);
    if (isClosedOnPick) close(true);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>, keyOptions: ListKeyOptions = {}) => {
    const { startIndex = 0, isFromTextField = false } = keyOptions;
    const isSpace = event.key === ' ' && !isFromTextField;
    if (!isOpen) {
      if (event.key === 'Enter' || isSpace || event.key === 'ArrowDown') {
        event.preventDefault();
        openAt(startIndex);
      }
      return;
    }
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && optionCount > 0) {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      // From no active entry, down starts at the first and up at the last.
      const from = activeIndex < 0 ? (step === 1 ? -1 : 0) : activeIndex;
      setActiveIndex((from + step + optionCount) % optionCount);
    } else if ((event.key === 'Enter' || isSpace) && activeIndex >= 0) {
      event.preventDefault();
      pick(activeIndex);
    }
  };

  // Escape anywhere in the control (its trigger, its search, its ×) closes an open list. The list
  // takes the Escape: a dialog round the browser must not close with it.
  const handleRootKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!isOpen || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    close(true);
  };

  // The focus leaving the control, by Tab or otherwise, closes its list.
  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    // A focus event's related target, when there is one, is always a node.
    const next = event.relatedTarget as Node | null;
    if (isOpen && !rootRef.current?.contains(next)) close(false);
  };

  const getOptionId = useCallback((index: number) => `${listId}-option-${index}`, [listId]);
  const activeDescendant = isOpen && activeIndex >= 0 ? getOptionId(activeIndex) : undefined;

  return {
    rootRef,
    triggerRef,
    panelRef,
    /** The list's state and handlers, without the refs, to read while rendering. */
    listbox: {
      listId,
      isOpen,
      openAt,
      close,
      activeIndex,
      setActiveIndex,
      isAlignedToEnd,
      pick,
      handleKeyDown,
      handleRootKeyDown,
      handleBlur,
      getOptionId,
      activeDescendant,
      /** The trigger's ARIA: a combobox that opens a listbox. */
      triggerAria: {
        role: 'combobox',
        'aria-haspopup': 'listbox',
        'aria-expanded': isOpen,
        'aria-controls': isOpen ? listId : undefined,
        'aria-activedescendant': activeDescendant,
      } as const,
    },
  };
};

/** What a list panel reads of its control's listbox state. */
type BrowserListboxState = Pick<
  ReturnType<typeof useBrowserListbox>['listbox'],
  | 'listId'
  | 'isAlignedToEnd'
  | 'activeIndex'
  | 'setActiveIndex'
  | 'pick'
  | 'getOptionId'
  | 'handleKeyDown'
  | 'activeDescendant'
>;

/** A search field at the top of a list, narrowing its entries. */
export type BrowserListSearch = {
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** The field's accessible name. */
  readonly label: string;
  readonly placeholder: string;
  /** Shown in place of the entries when the search leaves none. */
  readonly noMatchesLabel: string;
};

type BrowserListPanelProps<Value extends string> = {
  /** The panel's ref, which places the list where it is not cut off. */
  readonly panelRef: RefObject<HTMLDivElement | null>;
  readonly listbox: BrowserListboxState;
  /** `multi`: a checkbox in front of each entry; `single`: a check after the picked entry. */
  readonly mode: 'multi' | 'single';
  /** The list's accessible name. */
  readonly label: string;
  /** The entries shown, already narrowed by the search. */
  readonly options: readonly BrowserListOption<Value>[];
  readonly isPicked: (value: Value) => boolean;
  /** A search field over the entries; none when left out. */
  readonly search?: BrowserListSearch;
  readonly theme: ResolvedBrowserTheme;
};

/**
 * A browser list, as the design's list select draws one: a panel 4px under its control, at least
 * 220px wide, with 30px entries and, for a filter, a search field over them.
 *
 * @param props - The list's state, mode, name, entries, search and the browser theme.
 * @returns The open list.
 */
export const BrowserListPanel = <Value extends string>(props: BrowserListPanelProps<Value>) => {
  const { panelRef, listbox, mode, label, options, isPicked, search, theme } = props;
  const { activeIndex, getOptionId } = listbox;
  // The focus stays on the control, so the browser does not scroll the list to the active entry:
  // the list does, so the keys never move it out of sight.
  useEffect(() => {
    if (activeIndex < 0) return;
    const option = panelRef.current?.ownerDocument.getElementById(getOptionId(activeIndex));
    option?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, getOptionId, panelRef]);
  return (
    <Panel
      ref={panelRef}
      // A press in the panel keeps the focus where it is, or its blur would close the list; only
      // the search field takes it.
      onMouseDown={(event) => {
        if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
      }}
      isAlignedToEnd={listbox.isAlignedToEnd}
      backgroundColor={theme.popoverBackgroundColor}
      shadow={theme.popoverShadow}
      fontFamily={theme.fontFamily}
    >
      {search && (
        <PanelSearch
          textColor={theme.primaryTextColor}
          placeholderColor={theme.secondaryTextColor}
          lineColor={theme.fieldBorderColor}
          focusColor={theme.brandColor}
          backgroundColor={theme.popoverBackgroundColor}
        >
          <SearchGlyph />
          <input
            type="search"
            value={search.value}
            placeholder={search.placeholder}
            aria-label={search.label}
            aria-controls={listbox.listId}
            aria-activedescendant={listbox.activeDescendant}
            autoComplete="off"
            onChange={(event) => search.onChange(event.target.value)}
            onKeyDown={(event) => listbox.handleKeyDown(event, { isFromTextField: true })}
          />
        </PanelSearch>
      )}
      <OptionList
        id={listbox.listId}
        role="listbox"
        aria-label={label}
        aria-multiselectable={mode === 'multi' || undefined}
      >
        {options.map((option, index) => {
          const isOptionPicked = isPicked(option.value);
          return [
            option.isAfterSeparator && index > 0 && (
              <Separator
                key={`${option.value}-separator`}
                role="separator"
                color={theme.ruleColor}
              />
            ),
            <Option
              key={option.value}
              id={listbox.getOptionId(index)}
              role="option"
              aria-selected={isOptionPicked}
              isActive={index === listbox.activeIndex}
              hoverColor={theme.hoverSurfaceColor}
              textColor={theme.primaryTextColor}
              // Only a moving pointer makes an entry active: scrolling the list to the keys' entry
              // slides rows under a resting one, which must not take the active entry back.
              onMouseMove={(event) => {
                if (event.movementX !== 0 || event.movementY !== 0) listbox.setActiveIndex(index);
              }}
              onClick={() => listbox.pick(index)}
            >
              {mode === 'multi' && (
                <CheckboxIcon state={isOptionPicked ? 'checked' : 'unchecked'} />
              )}
              <OptionLabel title={option.label}>{option.label}</OptionLabel>
              {mode === 'single' && isOptionPicked && <CheckGlyph />}
            </Option>,
          ];
        })}
      </OptionList>
      {search && options.length === 0 && (
        <NoMatches role="status" color={theme.secondaryTextColor}>
          {search.noMatchesLabel}
        </NoMatches>
      )}
    </Panel>
  );
};

// At least 220px, and never narrower than its control; 4px under it.
const Panel = styled.div<{
  isAlignedToEnd: boolean;
  backgroundColor: string;
  shadow: string;
  fontFamily: string;
}>`
  position: absolute;
  top: calc(100% + 4px);
  ${({ isAlignedToEnd }) => (isAlignedToEnd ? 'right: 0;' : 'left: 0;')}
  z-index: 10;
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-sizing: border-box;
  min-width: max(220px, 100%);
  padding: 8px;
  border-radius: 4px;
  background: ${({ backgroundColor }) => backgroundColor};
  box-shadow: ${({ shadow }) => shadow};
  font-family: ${({ fontFamily }) => fontFamily};
`;

// The design's search box, 28px, inside the list.
const PanelSearch = styled.label<{
  textColor: string;
  placeholderColor: string;
  lineColor: string;
  focusColor: string;
  backgroundColor: string;
}>`
  display: flex;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  height: 28px;
  padding: 2px 8px;
  border-radius: 4px;
  color: ${({ placeholderColor }) => placeholderColor};
  box-shadow: inset 0 0 0 1px ${({ lineColor }) => lineColor};

  &:focus-within {
    box-shadow: inset 0 0 0 1px ${({ lineColor }) => lineColor},
      0 0 0 1px ${({ backgroundColor }) => backgroundColor},
      0 0 0 3px ${({ focusColor }) => focusColor};
  }

  & > svg {
    flex: 0 0 auto;
  }

  & > input {
    flex: 1 1 0;
    min-width: 0;
    padding: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: ${({ textColor }) => textColor};
    font: inherit;
    font-size: 13px;
    line-height: 16px;
  }

  & > input::placeholder {
    color: ${({ placeholderColor }) => placeholderColor};
    opacity: 1;
  }

  & > input::-webkit-search-cancel-button,
  & > input::-webkit-search-decoration {
    appearance: none;
  }
`;

const OptionList = styled.ul`
  display: flex;
  flex-direction: column;
  max-height: 240px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;

  &:empty {
    display: none;
  }
`;

const Option = styled.li<{ isActive: boolean; hoverColor: string; textColor: string }>`
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  height: 30px;
  padding: 0 8px;
  border-radius: 4px;
  color: ${({ textColor }) => textColor};
  background: ${({ isActive, hoverColor }) => (isActive ? hoverColor : 'transparent')};
  cursor: pointer;

  & > svg {
    flex: 0 0 auto;
  }
`;

// A hairline between groups of entries: no label, no hover, and the keys pass over it.
const Separator = styled.li<{ color: string }>`
  flex: 0 0 auto;
  height: 1px;
  margin: 8px 0;
  background: ${({ color }) => color};
`;

const OptionLabel = styled.span`
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const NoMatches = styled.div<{ color: string }>`
  padding: 6px 8px;
  color: ${({ color }) => color};
  font-size: 13px;
  line-height: 18px;
`;
