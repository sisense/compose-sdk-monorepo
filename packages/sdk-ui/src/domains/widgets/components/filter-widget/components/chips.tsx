/**
 * Chips — a short set of ready answers laid out as a row of buttons, one answer at a time.
 *
 * The generic core of every chips filter: it knows only `{ id, label, title }` items, and an
 * adapter decides what an id means (`time-frame/time-frame-chips.tsx` for Time Frame,
 * `value-chips.tsx` for a column's values). Which chips show, and how they wrap, is
 * `chips-layout.ts`.
 *
 * - **Single select.** A click picks an item; a click on the selected chip clears the
 *   selection. There is no `×`.
 * - **Neutral.** The selected chip keeps the field background and takes a primary-text border —
 *   no accent, no tint.
 * - **Size and Corner Radius** follow the Filter Style settings, like the bordered fields; a chip
 *   is never narrower than it is tall.
 * - **Tooltip.** An item's `title` shows on hover and on keyboard focus, and Escape closes it. It
 *   is hoverable: it stays while the pointer moves from the chip onto it.
 * - **`+N`.** Items that do not fit go behind a `+N` chip whose menu lists them, with an optional
 *   footer (Time Frame's preview bar). The menu keeps the keyboard contract of the other
 *   listboxes: ↑ / ↓ move, Enter or Space picks, Escape closes and focus returns to `+N`.
 * - **Search.** A `searchable` menu holding more than ten items gets a search box on top, which
 *   takes focus on open and narrows the rows by their accessible name in the browser; ↑ / ↓ still
 *   move through the rows from it.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import MuiPopper from '@mui/material/Popper';

import type { FilterWidgetControlAlignHorizontal } from '../types';
import { CHIP_MAX_WIDTH, CHIPS_GAP, CHIPS_STACK_WIDTH, planChips } from './chips-layout';
import type { ChipsLayout, ChipsLayoutMode } from './chips-layout';
import {
  FIELD_HEIGHT,
  FIELD_PADDING_X,
  FIELD_RADIUS,
  panel,
  spacing,
  typography,
} from './design-tokens';
import type { FieldRadius, FieldSize } from './design-tokens';
import { FieldInput, POPPER_MODIFIERS, SecondaryGlyph } from './field';
import type { FieldOwnProps } from './field';
import {
  fieldPaletteVars,
  fwFallback,
  fwFieldShadow,
  fwVar,
  useFieldPalette,
} from './field-palette';
import { SearchRow } from './filter-widget-panel';
import { Icon } from './icons';
import { useDismiss } from './use-dismiss';
import { useFieldId } from './use-field-id';

/** How tall the `+N` menu's list gets before it scrolls: ten rows. */
const MENU_LIST_HEIGHT = 10 * parseInt(panel.rowHeight, 10);

/** A `searchable` menu gets its search box past this many items — when its list scrolls. */
const MENU_SEARCH_THRESHOLD = 10;

/** Above the dashboard's own popovers, matching the controls' other portaled overlays. */
const POPOVER_Z_INDEX = 1301;

/** How long a tooltip stays after the pointer leaves its chip — time to move onto the tooltip. */
const TOOLTIP_HIDE_DELAY = 150;

/* The gap between a chip and its tooltip or menu, and the flip and the move back into the window a
   field's panel has: the "+N" menu opens under a chip low in the window too. */

/** One chip. */
export type ChipItem = {
  id: string;
  label: string;
  /** Shown on hover and focus — for Time Frame, the dates the frame resolves to. */
  title?: string;
  /**
   * The accessible name of the chip and of its menu row, when the label cannot be one — an
   * empty-string value's blank label. The menu search matches it too. Defaults to the label.
   */
  ariaLabel?: string;
};

/** Props of the chips control. */
export type ChipsProps = Pick<FieldOwnProps, 'size' | 'radius' | 'controlStyle' | 'className'> & {
  items: readonly ChipItem[];
  /** The selected item's id, or `null` for none. */
  value: string | null;
  /** A picked item's id, or `null` when the selected chip is clicked again. */
  onChange: (id: string | null) => void;
  /** Accessible name of the group. */
  ariaLabel: string;
  /** Accessible name of the `+N` chip, given how many items are behind it. */
  moreLabel: (count: number) => string;
  /**
   * Rendered under the `+N` menu's list, given the item under the pointer or the keyboard
   * highlight (`undefined` when there is none).
   */
  renderMenuFooter?: (pointedId: string | undefined) => ReactNode;
  /** Prefix of every test id — `<prefix>-chips`, `<prefix>-chip-<id>`, `<prefix>-chips-more`. */
  testIdPrefix: string;
  /**
   * Whether the `+N` menu gets a search box once it holds more than ten items. Off for Time
   * Frame, whose short catalogue never needs one.
   */
  searchable?: boolean;
  /**
   * Shows an item's `title` only while its label is cut off — the full text of a long value. Off,
   * every chip with a `title` has the tooltip (Time Frame's dates).
   */
  titleOnlyWhenCut?: boolean;
  /**
   * Filter Style's Align Horizontally. The row spans the widget's width, so the chips are placed
   * inside it rather than by the container around it.
   */
  align?: FilterWidgetControlAlignHorizontal;
  /**
   * Draws the chips as a disabled field is drawn — the selection still readable, its ring in the
   * secondary ink — and makes them inert: no chip takes focus, a click or a key does nothing, and
   * the `+N` menu does not open.
   */
  disabled?: boolean;
};

/** The start of a flex axis — where chips sit unless aligned otherwise. */
const FLEX_START = 'flex-start';

/** Where a row's chips sit along it, per Align Horizontally. */
const ALIGN_FLEX: Record<FilterWidgetControlAlignHorizontal, string> = {
  left: FLEX_START,
  center: 'center',
  right: 'flex-end',
};

/**
 * The chips control.
 * @param props - The items, the selection and its callback; see {@link ChipsProps}.
 * @returns The chips row.
 */
export function Chips(props: ChipsProps) {
  const {
    items,
    value,
    onChange,
    ariaLabel,
    moreLabel,
    renderMenuFooter,
    testIdPrefix,
    searchable = false,
    titleOnlyWhenCut = false,
    align = 'left',
    size = 's',
    radius = 's',
    controlStyle,
    className,
    disabled = false,
  } = props;
  const { t } = useTranslation();
  const palette = useFieldPalette(controlStyle);
  const paletteVars = fieldPaletteVars(palette);
  const fieldId = useFieldId();

  const rootRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(0);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [moreWidth, setMoreWidth] = useState(0);

  /* The room the row has. Before it is known — the first paint, or jsdom — every chip shows. */
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === 'undefined') {
      return;
    }
    /* A row sized to its chips has a fractional width that `clientWidth` rounds down, and every
       chip would then miss the fit by the fraction. The box's width, as the chips' own widths are
       read, rounded up, never leaves a row with less than the chips it was sized to. */
    const readAvailable = () =>
      Math.max(root.clientWidth, Math.ceil(root.getBoundingClientRect().width));
    const observer = new ResizeObserver(() => setAvailable(readAvailable()));
    observer.observe(root);
    setAvailable(readAvailable());
    return () => observer.disconnect();
  }, []);

  /* Each chip's own width, read off a hidden row holding all of them, so the layout can tell
     which fit without first drawing them. Re-read when the labels or the size change. */
  useLayoutEffect(() => {
    const row = measureRef.current;
    if (!row) {
      return;
    }
    const next: Record<string, number> = {};
    row.querySelectorAll<HTMLElement>('[data-chip-id]').forEach((chip) => {
      next[chip.dataset.chipId as string] = Math.min(
        CHIP_MAX_WIDTH,
        chip.getBoundingClientRect().width,
      );
    });
    setWidths(next);
    const more = row.querySelector<HTMLElement>('[data-chip-more]');
    setMoreWidth(more ? more.getBoundingClientRect().width : 0);
  }, [items, size, radius]);

  const ids = useMemo(() => items.map((item) => item.id), [items]);
  const byId = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  /* Menu rows are referenced by `aria-activedescendant`, so their DOM ids must be valid id
     tokens. An item id is a column value — it can hold spaces, or be empty — so the row's id is
     built from the item's position instead. */
  const indexById = useMemo(() => new Map(items.map((item, index) => [item.id, index])), [items]);
  const selected = value !== null && byId.has(value) ? value : null;

  const layout = useMemo(
    (): ChipsLayout =>
      available > 0
        ? planChips({ ids, widths, moreWidth, available, selected })
        : { mode: 'line', visible: [...ids], hidden: [] },
    [available, ids, widths, moreWidth, selected],
  );
  const hiddenItems = layout.hidden.map((id) => byId.get(id) as ChipItem);
  const selectedIsHidden = selected !== null && layout.hidden.includes(selected);

  /* A pick can take the clicked chip out of the row: clearing a frame surfaced from `+N` puts the
     row back in catalogue order, and that chip goes behind `+N`. Its button unmounts and focus
     would fall to the page, so the slot it held is remembered and focus goes to whatever fills it
     once the selection has changed. */
  const focusSlot = useRef<{ index: number; from: string | null } | null>(null);
  const pick = useCallback(
    (id: string, chip: HTMLElement) => {
      focusSlot.current =
        chip === document.activeElement
          ? { index: layout.visible.indexOf(id), from: selected }
          : null;
      onChange(id === selected ? null : id);
    },
    [onChange, selected, layout.visible],
  );

  /* ---- tooltip ---- */
  const [tip, setTip] = useState<{ id: string; anchor: HTMLElement } | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelHide = useCallback(() => {
    if (hideTimer.current !== null) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  }, []);
  useEffect(() => cancelHide, [cancelHide]);
  /* Leaving the chip does not close the tooltip at once, so the pointer can cross the gap onto
     it — the tooltip is hoverable (WCAG 1.4.13). Entering the tooltip keeps it open, and so does
     keyboard focus still on its chip: the pointer passing by must not take the dates away from a
     keyboard user — blur and Escape close it then. */
  const hideTipSoon = () => {
    cancelHide();
    hideTimer.current = setTimeout(() => {
      hideTimer.current = null;
      setTip((current) => (current && current.anchor === document.activeElement ? current : null));
    }, TOOLTIP_HIDE_DELAY);
  };
  const showTip = (id: string, anchor: HTMLElement) => {
    cancelHide();
    if (!byId.get(id)?.title) {
      return;
    }
    if (titleOnlyWhenCut) {
      const label = anchor.querySelector<HTMLElement>('[data-chip-label]');
      if (!label || label.scrollWidth <= label.clientWidth) {
        return;
      }
    }
    setTip({ id, anchor });
  };
  const hideTip = () => {
    cancelHide();
    setTip(null);
  };

  /* ---- +N menu ---- */
  const moreRef = useRef<HTMLButtonElement | null>(null);
  /* The menu's anchor, as state: the Popper needs the element on the render that opens it. */
  const [moreElement, setMoreElement] = useState<HTMLButtonElement | null>(null);
  const attachMore = useCallback((node: HTMLButtonElement | null) => {
    moreRef.current = node;
    setMoreElement(node);
  }, []);
  const listRef = useRef<HTMLUListElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | undefined>(undefined);
  const [hoveredId, setHoveredId] = useState<string | undefined>(undefined);
  const [query, setQuery] = useState('');
  const closeMenu = useCallback((refocus: boolean) => {
    setMenuOpen(false);
    setActiveId(undefined);
    setHoveredId(undefined);
    setQuery('');
    if (refocus) {
      moreRef.current?.focus();
    }
  }, []);
  /* Whether keyboard focus is on `+N` or in its menu. A resize that leaves nothing behind `+N`
     unmounts both, and focus would fall to the page; it goes to the last chip instead — where `+N`
     stood. Tracked by focus events, since an unmounted element sends no blur. */
  const moreHasFocus = useRef(false);
  /* Dismissed from outside — a pointer-down elsewhere, or Escape with focus already out of the
     menu: focus is wherever the user put it, so a later resize must not pull it back. The menu
     unmounts before focus moves, so no blur clears the flag. */
  const { anchorRef, overlayRef } = useDismiss<HTMLSpanElement>(menuOpen, () => {
    moreHasFocus.current = false;
    closeMenu(false);
  });

  /* What the menu lists: the items behind `+N`, narrowed by the search when there is one. A
     search matches the accessible name, so an empty value is found by the name it is read by. */
  const hasSearch = searchable && hiddenItems.length > MENU_SEARCH_THRESHOLD;
  const needle = hasSearch ? query.trim().toLowerCase() : '';
  const menuItems = needle
    ? hiddenItems.filter((item) => (item.ariaLabel ?? item.label).toLowerCase().includes(needle))
    : hiddenItems;
  const menuIds = menuItems.map((item) => item.id);

  /* The list — or the search box, when the menu has one — takes focus as it mounts, so the arrow
     keys work without a pointer. Callback refs, not an effect on `menuOpen`: the menu is portaled,
     and the portal mounts its children a render after the menu opens. */
  const attachList = useCallback(
    (node: HTMLUListElement | null) => {
      listRef.current = node;
      if (!hasSearch) {
        node?.focus();
      }
    },
    [hasSearch],
  );
  const attachSearch = useCallback((node: HTMLInputElement | null) => {
    node?.focus();
  }, []);

  /* With nothing left behind `+N` the menu is gone, so it is closed too — left open, it would come
     back by itself the next time the row narrows. */
  if (menuOpen && layout.hidden.length === 0) {
    setMenuOpen(false);
    setActiveId(undefined);
    setHoveredId(undefined);
    setQuery('');
  }
  /* A resize can bring the highlighted or hovered frame back into the row while others stay behind
     `+N`, and a search can narrow it out of the list; the menu no longer lists it, so neither may
     point at it. */
  if (activeId !== undefined && !menuIds.includes(activeId)) {
    setActiveId(undefined);
  }
  if (hoveredId !== undefined && !menuIds.includes(hoveredId)) {
    setHoveredId(undefined);
  }

  const onMoreFocus = () => {
    moreHasFocus.current = true;
  };
  const onMoreBlur = () => {
    moreHasFocus.current = false;
  };
  const hasHidden = layout.hidden.length > 0;
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (hasHidden || !moreHasFocus.current || !root) {
      return;
    }
    moreHasFocus.current = false;
    if (root.contains(document.activeElement)) {
      return;
    }
    const chips = root.querySelectorAll<HTMLElement>('[data-chips-row] button');
    chips[chips.length - 1]?.focus();
  }, [hasHidden]);

  useLayoutEffect(() => {
    const slot = focusSlot.current;
    const root = rootRef.current;
    if (!slot || slot.from === selected || !root) {
      return;
    }
    focusSlot.current = null;
    if (root.contains(document.activeElement)) {
      return;
    }
    const row = root.querySelector('[data-chips-row]');
    const chips = row ? Array.from(row.querySelectorAll<HTMLElement>('button')) : [];
    chips[Math.min(slot.index, chips.length - 1)]?.focus();
  }, [selected, layout.visible]);

  /* The chip holding keyboard focus. A resize can move it behind `+N` with no pick at all; its button
     unmounts and focus would fall to the page, so it goes to `+N`, where the chip now is. Runs after
     the pick's own restore above, which wins when both apply. */
  const focusedChip = useRef<string | null>(null);
  useLayoutEffect(() => {
    const id = focusedChip.current;
    const root = rootRef.current;
    if (id === null || layout.visible.includes(id) || !root) {
      return;
    }
    focusedChip.current = null;
    if (root.contains(document.activeElement)) {
      return;
    }
    moreRef.current?.focus();
  }, [layout.visible]);

  const pickFromMenu = (id: string) => {
    onChange(id === selected ? null : id);
    closeMenu(true);
  };

  /* From the search box, Home / End and Space stay the text field's own — they move the caret
     and type a space — and only the keys a text field has no use for drive the list. */
  const onMenuKeyDown = (event: KeyboardEvent<HTMLElement>, fromSearch = false) => {
    const index = activeId === undefined ? -1 : menuIds.indexOf(activeId);
    const last = menuIds.length - 1;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveId(menuIds[index < 0 ? 0 : Math.min(last, index + 1)]);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveId(menuIds[index <= 0 ? 0 : index - 1]);
    } else if (event.key === 'Home' && !fromSearch) {
      event.preventDefault();
      setActiveId(menuIds[0]);
    } else if (event.key === 'End' && !fromSearch) {
      event.preventDefault();
      setActiveId(menuIds[last]);
    } else if (
      (event.key === 'Enter' || (event.key === ' ' && !fromSearch)) &&
      activeId !== undefined
    ) {
      event.preventDefault();
      pickFromMenu(activeId);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
    } else if (event.key === 'Tab') {
      closeMenu(false);
    }
  };

  const menuId = `${fieldId}-more`;
  const rowDomId = (id: string) => `${menuId}-${indexById.get(id)}`;
  const activeDescendant = activeId === undefined ? undefined : rowDomId(activeId);
  const tipItem = tip ? byId.get(tip.id) : undefined;
  const stacked = layout.mode === 'stack';

  return (
    <Root
      ref={rootRef}
      className={className}
      style={paletteVars}
      role="group"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      data-testid={`${testIdPrefix}-chips`}
      data-layout={layout.mode}
      data-align={align}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && tip) {
          hideTip();
        }
      }}
    >
      <Row
        $mode={layout.mode}
        $align={align}
        data-testid={`${testIdPrefix}-chips-row`}
        data-chips-row
      >
        {layout.visible.map((id) => {
          const item = byId.get(id) as ChipItem;
          const isSelected = id === selected;
          return (
            <Chip
              key={id}
              type="button"
              $size={size}
              $radius={radius}
              $selected={isSelected}
              $fill={stacked}
              $disabled={disabled}
              disabled={disabled}
              aria-pressed={isSelected}
              aria-label={item.ariaLabel}
              data-testid={`${testIdPrefix}-chip-${id}`}
              data-chip-key={id}
              data-selected={isSelected ? 'true' : 'false'}
              onClick={(event) => pick(id, event.currentTarget)}
              onMouseEnter={(event) => showTip(id, event.currentTarget)}
              aria-describedby={tip?.id === id ? `${fieldId}-tip` : undefined}
              onMouseLeave={hideTipSoon}
              onFocus={(event) => {
                focusedChip.current = id;
                showTip(id, event.currentTarget);
              }}
              onBlur={() => {
                focusedChip.current = null;
                hideTip();
              }}
            >
              <ChipLabel data-chip-label>{item.label}</ChipLabel>
            </Chip>
          );
        })}
        {hiddenItems.length > 0 && (
          <span ref={anchorRef} style={{ display: 'inline-flex' }}>
            <Chip
              ref={attachMore}
              type="button"
              $size={size}
              $radius={radius}
              $selected={selectedIsHidden}
              $fill={false}
              $secondary
              $disabled={disabled}
              disabled={disabled}
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? menuId : undefined}
              aria-label={moreLabel(hiddenItems.length)}
              data-testid={`${testIdPrefix}-chips-more`}
              onClick={() => (menuOpen ? closeMenu(false) : setMenuOpen(true))}
              onFocus={onMoreFocus}
              onBlur={onMoreBlur}
            >
              {`+${hiddenItems.length}`}
            </Chip>
          </span>
        )}
      </Row>

      {/* Every chip at its own width, out of sight — what the layout measures. */}
      <MeasureRow ref={measureRef} aria-hidden="true">
        {items.map((item) => (
          <Chip
            key={item.id}
            type="button"
            tabIndex={-1}
            $size={size}
            $radius={radius}
            $selected={false}
            $fill={false}
            data-chip-id={item.id}
          >
            <ChipLabel>{item.label}</ChipLabel>
          </Chip>
        ))}
        <MeasureMoreSlot>
          <Chip
            type="button"
            tabIndex={-1}
            $size={size}
            $radius={radius}
            $selected={false}
            $fill={false}
            $secondary
            data-chip-more
          >
            {`+${items.length}`}
          </Chip>
        </MeasureMoreSlot>
      </MeasureRow>

      {tip && tipItem?.title && !menuOpen && (
        <MuiPopper
          open
          anchorEl={tip.anchor}
          placement="bottom-start"
          modifiers={POPPER_MODIFIERS}
          style={{ zIndex: POPOVER_Z_INDEX }}
        >
          <div style={{ ...paletteVars, fontFamily: palette.fontFamily }}>
            <TooltipBubble
              id={`${fieldId}-tip`}
              role="tooltip"
              data-testid={`${testIdPrefix}-chip-tooltip`}
              onMouseEnter={cancelHide}
              onMouseLeave={hideTipSoon}
            >
              {tipItem.title}
            </TooltipBubble>
          </div>
        </MuiPopper>
      )}

      {menuOpen && hiddenItems.length > 0 && (
        <MuiPopper
          open
          anchorEl={moreElement}
          placement="bottom-start"
          modifiers={POPPER_MODIFIERS}
          style={{ zIndex: POPOVER_Z_INDEX }}
        >
          <div ref={overlayRef} style={{ ...paletteVars, fontFamily: palette.fontFamily }}>
            <MenuShell $radius={radius} data-testid={`${testIdPrefix}-chips-menu`}>
              {hasSearch && (
                <SearchRow>
                  <SecondaryGlyph>
                    <Icon name="search" />
                  </SecondaryGlyph>
                  <FieldInput
                    ref={attachSearch}
                    type="text"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded
                    aria-autocomplete="list"
                    aria-controls={menuId}
                    aria-activedescendant={activeDescendant}
                    aria-label={t('filterWidget.controls.findInList')}
                    placeholder={t('filterWidget.controls.findInList')}
                    data-testid={`${testIdPrefix}-chips-menu-search`}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => onMenuKeyDown(event, true)}
                    onFocus={onMoreFocus}
                    onBlur={onMoreBlur}
                  />
                </SearchRow>
              )}
              <MenuList
                ref={attachList}
                id={menuId}
                role="listbox"
                aria-label={ariaLabel}
                aria-activedescendant={hasSearch ? undefined : activeDescendant}
                tabIndex={-1}
                onKeyDown={(event) => onMenuKeyDown(event)}
                onFocus={onMoreFocus}
                onBlur={onMoreBlur}
                onMouseLeave={() => setHoveredId(undefined)}
              >
                {menuItems.length === 0 && (
                  <MenuNotice data-testid={`${testIdPrefix}-chips-menu-empty`}>
                    {t('filterWidget.controls.noMatches')}
                  </MenuNotice>
                )}
                {menuItems.map((item) => {
                  const isSelected = item.id === selected;
                  return (
                    <MenuRow
                      key={item.id}
                      id={rowDomId(item.id)}
                      role="option"
                      aria-selected={isSelected}
                      aria-label={item.ariaLabel}
                      $active={item.id === activeId}
                      data-testid={`${testIdPrefix}-chips-menu-row-${item.id}`}
                      data-chip-key={item.id}
                      data-selected={isSelected ? 'true' : 'false'}
                      onMouseEnter={() => setHoveredId(item.id)}
                      onMouseMove={() => setHoveredId(item.id)}
                      onClick={() => pickFromMenu(item.id)}
                    >
                      <MenuRowLabel>{item.label}</MenuRowLabel>
                      {isSelected && <Icon name="check" />}
                    </MenuRow>
                  );
                })}
              </MenuList>
              {renderMenuFooter?.(hoveredId ?? activeId)}
            </MenuShell>
          </div>
        </MuiPopper>
      )}
    </Root>
  );
}

/* ---------------------------------------------------------------- *
 * styles
 * ---------------------------------------------------------------- */

const Root = styled.div`
  position: relative;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  font-family: ${fwVar('fontFamily', fwFallback.fontFamily)};
`;

/* A line or a wrap places its chips along the row; a stack, where the row is a column, across it. */
const Row = styled.div<{ $mode: ChipsLayoutMode; $align: FilterWidgetControlAlignHorizontal }>`
  display: flex;
  flex-direction: ${({ $mode }) => ($mode === 'stack' ? 'column' : 'row')};
  flex-wrap: ${({ $mode }) => ($mode === 'wrap' ? 'wrap' : 'nowrap')};
  gap: ${CHIPS_GAP}px;
  justify-content: ${({ $mode, $align }) => ($mode === 'stack' ? FLEX_START : ALIGN_FLEX[$align])};
  align-items: ${({ $mode, $align }) => ($mode === 'stack' ? ALIGN_FLEX[$align] : FLEX_START)};
  max-width: 100%;
`;

/* Out of sight but laid out, so each chip has its natural width to read. Zero-high and clipping,
   so the row it holds never adds to a scrolling ancestor's overflow. It is as wide as all the
   chips side by side (the `+N` chip is out of flow), so a control sized by its content — a chips
   filter beside others in a row — takes the room its whole set needs, not the room of the chips
   it shows now. */
const MeasureRow = styled.div`
  position: relative;
  width: max-content;
  max-width: 100%;
  height: 0;
  overflow: hidden;
  display: flex;
  gap: ${CHIPS_GAP}px;
  visibility: hidden;
  pointer-events: none;
  white-space: nowrap;
`;

/* The `+N` chip's measure: laid out to be read, but out of the row's width. */
const MeasureMoreSlot = styled.span`
  position: absolute;
  top: 0;
  left: 0;
`;

type ChipStyleProps = {
  $size: FieldSize;
  $radius: FieldRadius;
  $selected: boolean;
  /** Stacked: the chip is as wide as the row (188px at most — the stack width). */
  $fill: boolean;
  /** The `+N` chip reads a step back. */
  $secondary?: boolean;
  /** Drawn as a disabled field: the muted surface and the secondary ink, the ring kept. */
  $disabled?: boolean;
};

const Chip = styled.button<ChipStyleProps>`
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: ${({ $fill }) => ($fill ? FLEX_START : 'center')};
  box-sizing: border-box;
  width: ${({ $fill }) => ($fill ? '100%' : 'auto')};
  min-width: ${({ $size }) => FIELD_HEIGHT[$size]};
  max-width: ${({ $fill }) => ($fill ? `${CHIPS_STACK_WIDTH}px` : `${CHIP_MAX_WIDTH}px`)};
  height: ${({ $size }) => FIELD_HEIGHT[$size]};
  margin: 0;
  padding: 0 ${({ $size }) => FIELD_PADDING_X[$size]};
  font-family: inherit;
  font-size: ${typography.label.size};
  font-weight: ${typography.label.weight};
  line-height: ${typography.label.lineHeight};
  white-space: nowrap;
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};
  background: ${({ $disabled }) =>
    $disabled ? fwVar('surfaceMuted', fwFallback.surfaceMuted) : fwVar('bg', fwFallback.bg)};
  border: ${spacing.borderWidth} solid
    ${({ $selected, $disabled }) =>
      $selected
        ? $disabled
          ? fwVar('textSecondary', fwFallback.textSecondary)
          : fwVar('textPrimary', fwFallback.textPrimary)
        : fwVar('border', fwFallback.border)};
  border-radius: ${({ $radius }) => FIELD_RADIUS[$radius]};

  /* Doubled so a host \`button\` rule cannot paint its own ink on this native button. */
  && {
    color: ${({ $secondary, $disabled }) =>
      $secondary || $disabled
        ? fwVar('textSecondary', fwFallback.textSecondary)
        : fwVar('textPrimary', fwFallback.textPrimary)};
  }

  &:hover:not([aria-pressed='true']):not(:disabled) {
    background: ${fwVar('surfaceMuted', fwFallback.surfaceMuted)};
  }
`;

const ChipLabel = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const TooltipBubble = styled.div`
  box-sizing: border-box;
  width: max-content;
  max-width: 320px;
  padding: 6px 10px;
  font-size: ${typography.label.size};
  line-height: 1.45;
  color: ${fwVar('textPrimary', fwFallback.textPrimary)};
  word-break: break-word;
  background: ${fwVar('bg', fwFallback.bg)};
  border-radius: 4px;
  box-shadow: ${fwFieldShadow};
`;

const MenuShell = styled.div<{ $radius: FieldRadius }>`
  display: flex;
  flex-direction: column;
  gap: ${spacing.xs};
  box-sizing: border-box;
  width: ${panel.width};
  padding: 12px;
  background: ${fwVar('panelBg', fwFallback.panelBg)};
  border-radius: ${({ $radius }) => FIELD_RADIUS[$radius]};
  box-shadow: ${fwFieldShadow};
`;

const MenuList = styled.ul`
  display: flex;
  flex-direction: column;
  max-height: ${MENU_LIST_HEIGHT}px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;

  &:focus {
    outline: none;
  }
`;

const MenuRow = styled.li<{ $active: boolean }>`
  display: flex;
  flex: 0 0 auto;
  gap: ${spacing.xs};
  align-items: center;
  justify-content: space-between;
  box-sizing: border-box;
  height: ${panel.rowHeight};
  padding: 0 ${spacing.m};
  cursor: pointer;
  background: ${({ $active }) =>
    $active ? fwVar('rowHover', fwFallback.rowHover) : 'transparent'};

  &:hover {
    background: ${fwVar('rowHover', fwFallback.rowHover)};
  }
`;

const MenuNotice = styled.li`
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  box-sizing: border-box;
  height: ${panel.rowHeight};
  padding: 0 ${spacing.m};
  font-size: ${typography.paragraph.size};
  line-height: ${typography.paragraph.lineHeight};
  color: ${fwVar('textSecondary', fwFallback.textSecondary)};
`;

const MenuRowLabel = styled.span`
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
  font-size: ${typography.paragraph.size};
  line-height: ${typography.paragraph.lineHeight};
  color: ${fwVar('textPrimary', fwFallback.textPrimary)};
  text-overflow: ellipsis;
  white-space: nowrap;
`;
