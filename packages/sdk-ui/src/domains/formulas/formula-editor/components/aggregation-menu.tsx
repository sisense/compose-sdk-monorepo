/**
 * The aggregation menu, rendered once for both places that offer it: the column list below the
 * editor, and the card on a token in the formula. The design states they are the same menu, so
 * they are the same component — neither can drift from the other.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import styled from '@emotion/styled';

import {
  type AggregationGroup,
  type AggregationOption,
  sameOption,
} from '../core/column-aggregations';
import { useCloseOnEscape } from '../hooks/use-dialog-keys';
import { tokens as T } from '../tokens';
import { CheckIcon, ChevronRightIcon } from './icons';

/**
 * Width the caller must reserve when placing the menu.
 */
export const AGG_MENU_WIDTH = 220;

/**
 * Marks the control that opens a menu. A press on it is not "outside": without this the press would
 * close the menu and the click that follows would immediately reopen it, so the control could never
 * be used to close what it opened.
 */
export const AGG_MENU_TRIGGER_ATTR = 'data-agg-menu-trigger';

const SUBMENU_WIDTH = 172;
/** How far the submenu overlaps its menu, so the pointer crosses into it without a gap. */
const SUBMENU_OVERLAP = 10;
/** CSDK's own menu row height (`MenuItem`), so the editor's menus read like the rest of CSDK. */
const ITEM_HEIGHT = 29;

/**
 * How far right the menu can reach from its left edge: its width, or — when an option opens a
 * submenu, which opens past the menu's right edge — as far as that submenu goes.
 *
 * @param groups - The groups the menu will show.
 * @returns The menu's reach in px.
 */
export function aggregationMenuReach(groups: AggregationGroup[]): number {
  const hasSubmenu = groups.some((group) => group.options.some((o) => o.submenu?.length));
  return hasSubmenu ? AGG_MENU_WIDTH - SUBMENU_OVERLAP + SUBMENU_WIDTH : AGG_MENU_WIDTH;
}

/**
 * Height the menu will occupy, so the caller can flip it above a button near the viewport edge.
 *
 * @param groups - The groups the menu will show.
 * @returns The menu's height in px: a row per option, plus its group labels, dividers and border.
 */
export function aggregationMenuHeight(groups: AggregationGroup[]): number {
  const rows = groups.reduce((total, group) => total + group.options.length, 0);
  const chrome = groups.reduce(
    (total, group) => total + (group.label ? 22 : 0) + (group.divider ? 9 : 0),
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
  /** Viewport-fixed placement, from `placeRowMenu`. */
  position: { top: number; left: number };
  /** The option currently in force, ticked in the list. */
  current?: AggregationOption;
  /** Called with the option picked; an entry that opens a submenu is not itself pickable. */
  onSelect: (option: AggregationOption) => void;
  /** Called on Escape, or when a press lands outside the menu. */
  onClose: () => void;
  /** Kept open while the pointer is inside, for the card's hover group. */
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

/**
 * A viewport-fixed menu of aggregations, grouped as the design groups them (a date shows its levels
 * above its aggregates, with `Time` opening a submenu to the side).
 *
 * Aggregations only. Fusion put a filter at the bottom of this menu; a filter is not an
 * aggregation, so it lives in the card instead, on the rows that can have one.
 *
 * @param props - Component props; see {@link AggregationMenuProps}.
 * @returns The menu, with the open submenu (if any) beside it.
 */
export function AggregationMenu(props: AggregationMenuProps) {
  const { groups, position, current, onSelect, onClose, onMouseEnter, onMouseLeave } = props;
  // Which submenu is open, and the vertical offset it opens at (aligned to its parent row). Opened
  // from the keyboard, it records the row it came from: it takes the focus, and ArrowLeft gives it
  // back to that row.
  const [submenu, setSubmenu] = useState<{
    option: AggregationOption;
    top: number;
    from?: HTMLElement;
  } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (submenu?.from) submenuRef.current?.querySelector<HTMLElement>('[tabindex]')?.focus();
  }, [submenu]);
  // The latest `onClose`, for the document listener below, which subscribes once. Written after
  // each commit, never during render, so it is current before any press can reach the listener.
  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  // Escape closes the menu only: the card or the dialog under it stays.
  useCloseOnEscape(onClose);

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
      style={position}
      role="menu"
      onMouseDown={(event) => event.stopPropagation()}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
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
              onOpenSubmenu={(top, from) => setSubmenu({ option, top, from })}
              onCloseSubmenu={() => setSubmenu(null)}
            />
          ))}
        </div>
      ))}

      {submenu && (
        <Submenu ref={submenuRef} style={{ top: submenu.top }} role="menu">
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
  /** Opens this row's submenu at `top`; `from` is the row when the keyboard opened it. */
  onOpenSubmenu?: (top: number, from?: HTMLElement) => void;
  onCloseSubmenu?: () => void;
  /** A submenu entry's way back to its row (ArrowLeft). */
  onBack?: () => void;
}) {
  const hasSubmenu = !!option.submenu?.length;
  // A row with a submenu opens it, by pointer or key alike; any other row is picked.
  const choose = (row: HTMLElement, viaKeyboard: boolean) => {
    if (hasSubmenu) onOpenSubmenu?.(row.offsetTop, viaKeyboard ? row : undefined);
    else onSelect(option);
  };
  return (
    <Item
      role={hasSubmenu ? 'menuitem' : 'menuitemradio'}
      aria-haspopup={hasSubmenu ? 'menu' : undefined}
      aria-checked={hasSubmenu ? undefined : checked}
      tabIndex={0}
      onMouseEnter={(event) => {
        if (hasSubmenu) onOpenSubmenu?.(event.currentTarget.offsetTop);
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
      {option.glyph && <Glyph>{option.glyph}</Glyph>}
      <ItemName>{option.name}</ItemName>
      {hasSubmenu && <ChevronRightIcon size={13} color={T.textSecondary} />}
      {checked && !hasSubmenu && <CheckIcon size={14} color={T.brand800} />}
    </Item>
  );
}

const Menu = styled.div`
  position: fixed;
  z-index: 1502;
  width: ${AGG_MENU_WIDTH}px;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusModal};
  box-shadow: ${T.shadowMd};
  font-family: ${T.fontUi};
`;
const Submenu = styled.div`
  position: absolute;
  left: ${AGG_MENU_WIDTH - SUBMENU_OVERLAP}px;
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
    background: rgba(19, 29, 36, 0.04);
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
  font-size: 12px;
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
