import type { MenuAlignment, MenuItemSection, MenuPosition } from '@/types';

/** Options of a context menu to open. */
export type MenuOptions = {
  /** Identifier of the menu. */
  readonly id?: string;
  /** Position of the menu on the page. */
  position: MenuPosition;
  /** Sections of menu items. */
  itemSections: MenuItemSection[];
  /** Called when the menu closes. */
  onClose?: () => void;
  /** Alignment of the menu relative to its position. */
  alignment?: MenuAlignment;
};

/** @internal */
export type BeforeMenuOpenHandler = (options: MenuOptions) => MenuOptions | null;
/** Opens a context menu with the given options. */
export type OpenMenuFn = (options: MenuOptions) => void;
