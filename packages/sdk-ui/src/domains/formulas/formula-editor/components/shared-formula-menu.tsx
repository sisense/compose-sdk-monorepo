import { useEffect, useRef } from 'react';

import styled from '@emotion/styled';

import { type AnchorRect, placeBesideRow } from '../core/anchor-position';
import { useCloseOnEscape } from '../hooks/use-dialog-keys';
import { tokens as T } from '../tokens';
import { PencilIcon, TrashIcon, UsageIcon } from './icons';

/** One action on a shared formula's row menu. A click on the row itself inserts the formula. */
export type SharedFormulaAction = 'usage' | 'edit' | 'delete';

/**
 * Props for {@link SharedFormulaMenu}.
 */
export interface SharedFormulaMenuProps {
  /** Viewport rect of the ⋯ button the menu opens from: right of it when that fits, else below. */
  anchor: AnchorRect;
  /** Viewport rect of the row; opened right of the button, the menu's first item is level with it. */
  row: AnchorRect;
  /** Which actions to offer. During an edit session the design keeps only where-used. */
  actions: SharedFormulaAction[];
  /** Called with the action picked by click, Enter or Space. */
  onSelect: (action: SharedFormulaAction) => void;
  /** Called on Escape, or on a press anywhere outside the menu. */
  onClose: () => void;
}

const LABELS: Record<SharedFormulaAction, string> = {
  usage: 'Where used',
  edit: 'Edit',
  delete: 'Delete',
};

const ICONS: Record<SharedFormulaAction, typeof UsageIcon> = {
  usage: UsageIcon,
  edit: PencilIcon,
  delete: TrashIcon,
};

const MENU_WIDTH = 208;
/** CSDK's own menu row height (`MenuItem`), so the editor's menus read like the rest of CSDK. */
const ITEM_HEIGHT = 29;

/**
 * The row's ⋯ menu — the single affordance that replaced Fusion's four hover icons. Rendered as a
 * fixed-position layer so it escapes the catalog panel's scroll container. It opens right of the
 * button, over the editor's edge, with its first item level with the row, when that fits (beside a
 * small editor with room around it); otherwise below the button — or above it when there is no room
 * below. Where used and Delete then open in the same spot.
 *
 * @param props - Component props.
 * @returns The menu, over a transparent layer that catches presses outside it.
 */
export function SharedFormulaMenu(props: SharedFormulaMenuProps) {
  const { anchor, row, actions, onSelect, onClose } = props;
  const ref = useRef<HTMLDivElement | null>(null);
  const opener = useRef<Element | null>(null);

  // Focus moves to the first item, so a keyboard user can pick one, as in the row popovers. The
  // opener is kept from the first run: StrictMode runs this again with an item already focused.
  useEffect(() => {
    opener.current ??= document.activeElement;
    ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, []);

  // The focus goes back to the ⋯ before the menu closes: the row shows its ⋯ only while the menu
  // is open or the row has the focus, and a hidden button cannot take it.
  const handBack = () => {
    const previous = opener.current;
    if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
  };
  const close = () => {
    handBack();
    onClose();
  };
  const select = (action: SharedFormulaAction) => {
    handBack();
    onSelect(action);
  };

  useCloseOnEscape(close);

  // Rows and the border: like CSDK's menus, no padding above the first row or below the last.
  const height = actions.length * ITEM_HEIGHT + 2;
  const position = placeBesideRow(
    row,
    anchor,
    { width: MENU_WIDTH, height },
    { width: window.innerWidth, height: window.innerHeight },
  );

  return (
    <>
      {/*
        An invisible full-screen layer under the menu. A dismissing press lands HERE and goes no
        further — without it the same press also activates whatever sits behind the menu (a row, a
        chip, the editor), so closing the menu had side effects.
      */}
      <Backdrop
        onMouseDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          close();
        }}
        onClick={(event) => event.stopPropagation()}
        onContextMenu={(event) => {
          event.preventDefault();
          close();
        }}
      />
      <Menu ref={ref} role="menu" style={position}>
        {actions.map((action) => {
          const Icon = ICONS[action];
          return (
            <Item
              key={action}
              role="menuitem"
              tabIndex={0}
              $danger={action === 'delete'}
              onClick={() => select(action)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  select(action);
                }
              }}
            >
              <Icon color={action === 'delete' ? T.negative : T.iconPrimary} />
              {LABELS[action]}
            </Item>
          );
        })}
      </Menu>
    </>
  );
}

SharedFormulaMenu.displayName = 'SharedFormulaMenu';

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  background: transparent;
  /* Just under the menu, above everything else the editor renders. */
  z-index: 1449;
`;
const Menu = styled.div`
  position: fixed;
  width: ${MENU_WIDTH}px;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusModal};
  box-shadow: ${T.shadowMd};
  z-index: 1450;
`;
// Delete reads in the destructive colour.
const Item = styled.div<{ $danger: boolean }>`
  display: flex;
  align-items: center;
  gap: 9px;
  height: ${ITEM_HEIGHT}px;
  box-sizing: border-box;
  padding: 0 12px;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${({ $danger }) => ($danger ? T.negative : T.textPrimary)};
  cursor: pointer;
  &:hover {
    background: rgba(19, 29, 36, 0.04);
  }
`;
