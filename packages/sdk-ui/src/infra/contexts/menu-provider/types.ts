import type { MenuAlignment, MenuItemSection, MenuPosition } from '@/types';

export type MenuOptions = {
  readonly id?: string;
  position: MenuPosition;
  itemSections: MenuItemSection[];
  onClose?: () => void;
  alignment?: MenuAlignment;
};

/** @internal */
export type BeforeMenuOpenHandler = (options: MenuOptions) => MenuOptions | null;
export type OpenMenuFn = (options: MenuOptions) => void;
