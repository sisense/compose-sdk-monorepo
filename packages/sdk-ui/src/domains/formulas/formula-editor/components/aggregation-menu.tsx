/**
 * The aggregation menu, rendered once for both places that offer it: the column list below the
 * editor, and the card on a token in the formula. The design states they are the same menu, so
 * they are the same component — neither can drift from the other.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import styled from '@emotion/styled';

import { useCloseOnEscape } from '@/shared/hooks/use-close-on-escape';

import { type Placement, placeSubmenu } from '../core/anchor-position';
import {
  type AggregationGroup,
  type AggregationOption,
  sameOption,
} from '../core/column-aggregations';
import { usePopupFrame } from '../hooks/use-popup-frame';
import { tokens as T } from '../tokens';
import { AggregationGlyph } from './aggregation-glyph';
import { CheckIcon, ChevronRightIcon } from './icons';

/**
 * The menu's width, its border included: what the caller places it against.
 */
export const AGG_MENU_WIDTH = 222;

/**
 * Marks the control that opens a menu. A press on it is not "outside": without this the press would
 * close the menu and the click that follows would immediately reopen it, so the control could never
 * be used to close what it opened.
 */
export const AGG_MENU_TRIGGER_ATTR = 'data-agg-menu-trigger';

const SUBMENU_WIDTH = 174;
/** CSDK's own menu row height (`MenuItem`), so the editor's menus read like the rest of CSDK. */
const ITEM_HEIGHT = 29;
/** A group label: 16px of text under 6px and over 4px of padding. */
const LABEL_HEIGHT = 26;
/** A divider: 1px with 4px above and below. */
const DIVIDER_HEIGHT = 9;

/**
 * Height the menu will occupy, so the caller can hang it above its element when there is no room
 * below.
 *
 * @param groups - The groups the menu will show.
 * @returns The menu's height in px: a row per option, plus its group labels, dividers and border.
 */
export function aggregationMenuHeight(groups: AggregationGroup[]): number {
  const rows = groups.reduce((total, group) => total + group.options.length, 0);
  const chrome = groups.reduce(
    (total, group) =>
      total + (group.label ? LABEL_HEIGHT : 0) + (group.divider ? DIVIDER_HEIGHT : 0),
    2,
  );
  return rows * ITEM_HEIGHT + chrome;
}

/**
 * Props for {@link AggregationMenu}.
 */
export interface AggregationMenuProps {
  /** The aggregations to offer, in display order. */
  groups: AggregationGroup[];
  /** Viewport-fixed placement, from `placeOnEdge`; a `maxHeight` makes its entries scroll. */
  position: Placement;
  /** The option currently in force, ticked in the list. */
  current?: AggregationOption;
  /**
   * The control that opened the menu. The menu takes the focus when it opens, and gives it back to
   * the control when it closes holding it, so the keyboard carries on from where it was.
   */
  trigger?: HTMLElement | null;
  /** Called with the option picked; an entry that opens a submenu is not itself pickable. */
  onSelect: (option: AggregationOption) => void;
  /** Called on Escape, or when a press lands outside the menu. */
  onClose: () => void;
  /** Kept open while the pointer is inside, for the card's hover group. */
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

/**
 * Moves the focus through a list of menu entries: ArrowDown and ArrowUp to the next and the
 * previous, around the ends, Home and End to the first and the last.
 *
 * @param event - A key pressed in the list, `event.currentTarget`.
 * @returns Whether the key moved the focus.
 */
export function moveFocus(event: React.KeyboardEvent<HTMLElement>): boolean {
  const entries = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]'),
  );
  const at = entries.indexOf(event.target as HTMLElement);
  const last = entries.length - 1;
  const next = {
    ArrowDown: at === last ? 0 : at + 1,
    ArrowUp: at <= 0 ? last : at - 1,
    Home: 0,
    End: last,
  }[event.key];
  if (next === undefined || last < 0) return false;
  event.preventDefault();
  entries[next].focus();
  return true;
}

/**
 * A viewport-fixed menu of aggregations, grouped as the design groups them (a date shows its levels
 * above its aggregates, with `Time` opening a submenu to the side).
 *
 * It takes the focus when it opens, onto the option in force or the first. The arrows move through
 * its entries, Enter or Space picks one, ArrowRight opens `Time` and ArrowLeft leaves it; Escape and
 * Tab close it, and the focus goes back to its `trigger`.
 *
 * Aggregations only. Fusion put a filter at the bottom of this menu; a filter is not an
 * aggregation, so it lives in the card instead, on the rows that can have one.
 *
 * @param props - Component props; see {@link AggregationMenuProps}.
 * @returns The menu, with the open submenu (if any) beside it.
 */
export function AggregationMenu(props: AggregationMenuProps) {
  const { groups, position, current, trigger, onSelect, onClose, onMouseEnter, onMouseLeave } =
    props;
  // Which submenu is open, the side it opens on and its top, level with its entry (`placeSubmenu`).
  // Opened from the keyboard, it records the row it came from: it takes the focus, and ArrowLeft
  // gives it back to that row.
  const [submenu, setSubmenu] = useState<{
    option: AggregationOption;
    side: 'left' | 'right';
    top: number;
    from?: HTMLElement;
  } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const frame = usePopupFrame();
  const openSubmenu = (option: AggregationOption, row: HTMLElement, from?: HTMLElement) => {
    const menu = rootRef.current;
    if (!menu) return;
    const size = { width: SUBMENU_WIDTH, height: (option.submenu?.length ?? 0) * ITEM_HEIGHT + 2 };
    const placed = placeSubmenu(
      row.getBoundingClientRect(),
      menu.getBoundingClientRect(),
      size,
      frame.getBounds(),
    );
    setSubmenu({ option, from, ...placed });
  };
  useEffect(() => {
    if (submenu?.from) submenuRef.current?.querySelector<HTMLElement>('[tabindex]')?.focus();
  }, [submenu]);
  // In a layout effect, so the focus goes back before the commit that closes the menu hides a row's
  // ⋮ — which, focused, then stays shown.
  useLayoutEffect(() => {
    const root = rootRef.current;
    (
      root?.querySelector<HTMLElement>('[aria-checked="true"]') ??
      root?.querySelector<HTMLElement>('[role^="menuitem"]')
    )?.focus();
    return () => {
      if (root?.contains(document.activeElement)) trigger?.focus();
    };
  }, [trigger]);
  // The latest `onClose`, for the document listener below, which subscribes once. Written after
  // each commit, never during render, so it is current before any press can reach the listener.
  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  // Escape closes the menu only: the card or the dialog under it stays.
  useCloseOnEscape(onClose);

  // A menu that closes under the pointer — a pick closes it — gets no mouseleave, so it reports the
  // leave itself: the card it belongs to counts the pointer in and out, and would wait for it.
  const pointerInside = useRef(false);
  const onMouseLeaveRef = useRef(onMouseLeave);
  useLayoutEffect(() => {
    onMouseLeaveRef.current = onMouseLeave;
  });
  useEffect(
    () => () => {
      if (pointerInside.current) onMouseLeaveRef.current?.();
    },
    [],
  );

  // A press anywhere else closes the menu — including one on the card underneath it, which would
  // otherwise leave the menu stranded until the user pressed outside the card entirely.
  useEffect(() => {
    const onPress = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (rootRef.current?.contains(target) || target?.closest?.(`[${AGG_MENU_TRIGGER_ATTR}]`)) {
        return;
      }
      onCloseRef.current();
    };
    document.addEventListener('mousedown', onPress, true);
    return () => document.removeEventListener('mousedown', onPress, true);
  }, []);

  return (
    <Menu
      ref={rootRef}
      style={{ top: position.top, left: position.left }}
      role="menu"
      onMouseDown={(event) => event.stopPropagation()}
      onMouseEnter={() => {
        pointerInside.current = true;
        onMouseEnter?.();
      }}
      onMouseLeave={() => {
        pointerInside.current = false;
        onMouseLeave?.();
      }}
      // Tab leaves the menu: it closes, and the focus moves on from its trigger.
      onKeyDown={(event) => event.key === 'Tab' && onClose()}
    >
      {/* Its border is the menu's, so it scrolls in 2px less than the menu may take. */}
      <MenuEntries
        style={{ maxHeight: position.maxHeight === undefined ? undefined : position.maxHeight - 2 }}
        // Off `Time`, its submenu closes: it is open only beside the entry the keyboard is on.
        onKeyDown={(event) => moveFocus(event) && setSubmenu(null)}
      >
        {groups.map((group, index) => (
          <div key={group.label ?? `group-${index}`}>
            {group.divider && <Divider />}
            {group.label && <GroupLabel>{group.label}</GroupLabel>}
            {group.options.map((option) => (
              <MenuItem
                key={option.name}
                option={option}
                checked={sameOption(current, option)}
                onSelect={onSelect}
                onOpenSubmenu={(row, from) => openSubmenu(option, row, from)}
                onCloseSubmenu={() => setSubmenu(null)}
              />
            ))}
          </div>
        ))}
      </MenuEntries>

      {submenu && (
        <Submenu
          ref={submenuRef}
          style={
            submenu.side === 'right'
              ? { top: submenu.top, left: '100%' }
              : { top: submenu.top, right: '100%' }
          }
          role="menu"
          onKeyDown={moveFocus}
        >
          {submenu.option.submenu?.map((option) => (
            <MenuItem
              key={option.name}
              option={option}
              checked={sameOption(current, option)}
              onSelect={onSelect}
              onBack={() => {
                setSubmenu(null);
                submenu.from?.focus();
              }}
            />
          ))}
        </Submenu>
      )}
    </Menu>
  );
}

function MenuItem({
  option,
  checked,
  onSelect,
  onOpenSubmenu,
  onCloseSubmenu,
  onBack,
}: {
  option: AggregationOption;
  checked: boolean;
  onSelect: (option: AggregationOption) => void;
  /** Opens this row's submenu beside `row`; `from` is the row when the keyboard opened it. */
  onOpenSubmenu?: (row: HTMLElement, from?: HTMLElement) => void;
  onCloseSubmenu?: () => void;
  /** A submenu entry's way back to its row (ArrowLeft). */
  onBack?: () => void;
}) {
  const hasSubmenu = !!option.submenu?.length;
  // A row with a submenu opens it, by pointer or key alike; any other row is picked.
  const choose = (row: HTMLElement, viaKeyboard: boolean) => {
    if (hasSubmenu) onOpenSubmenu?.(row, viaKeyboard ? row : undefined);
    else onSelect(option);
  };
  return (
    <Item
      role={hasSubmenu ? 'menuitem' : 'menuitemradio'}
      aria-haspopup={hasSubmenu ? 'menu' : undefined}
      aria-checked={hasSubmenu ? undefined : checked}
      // The arrows move between entries; Tab leaves the menu.
      tabIndex={-1}
      onMouseEnter={(event) => {
        if (hasSubmenu) onOpenSubmenu?.(event.currentTarget);
        else onCloseSubmenu?.();
      }}
      onClick={(event) => choose(event.currentTarget, false)}
      onKeyDown={(event) => {
        if (
          event.key === 'Enter' ||
          event.key === ' ' ||
          (hasSubmenu && event.key === 'ArrowRight')
        ) {
          event.preventDefault();
          choose(event.currentTarget, true);
        } else if (event.key === 'ArrowLeft' && onBack) {
          event.preventDefault();
          onBack();
        }
      }}
    >
      {option.glyph && (
        <Glyph>
          <AggregationGlyph glyph={option.glyph} />
        </Glyph>
      )}
      <ItemName>{option.name}</ItemName>
      {hasSubmenu && <ChevronRightIcon size={13} color={T.textSecondary} />}
      {checked && !hasSubmenu && <CheckIcon size={14} color={T.brand800} />}
    </Item>
  );
}

const Menu = styled.div`
  position: fixed;
  z-index: 1502;
  box-sizing: border-box;
  width: ${AGG_MENU_WIDTH}px;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusModal};
  box-shadow: ${T.shadowMd};
  font-family: ${T.fontUi};
`;
/** The entries; they scroll when the editor's frame leaves the menu less room than it needs. */
const MenuEntries = styled.div`
  overflow-y: auto;
`;
/** Edge to edge with the menu: `left`/`right: 100%` lays its border over the menu's. */
const Submenu = styled.div`
  position: absolute;
  box-sizing: border-box;
  width: ${SUBMENU_WIDTH}px;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusModal};
  box-shadow: ${T.shadowMd};
`;
const Item = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  height: ${ITEM_HEIGHT}px;
  box-sizing: border-box;
  padding: 0 12px;
  font-size: 13px;
  line-height: 1;
  color: ${T.textPrimary};
  cursor: pointer;
  background: transparent;

  &:hover {
    background: ${T.hover};
  }
`;
/** The menu's leading gutter. A submenu entry has none — its parent row already said what it is. */
const Glyph = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  flex: none;
  font-family: ${T.fontCode};
  font-size: 11px;
  line-height: 1;
  color: ${T.textSecondary};
`;
const ItemName = styled.span`
  flex: 1;
  min-width: 0;
`;
const GroupLabel = styled.div`
  padding: 6px 12px 4px;
  font-family: ${T.fontDisplay};
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${T.textTertiary};
`;
const Divider = styled.div`
  height: 1px;
  margin: 4px 0;
  background: ${T.borderSubtle};
`;
