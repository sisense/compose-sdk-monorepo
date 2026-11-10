/**
 * Inline SVG icons for the formula editor, matching the Sisense DS line-icon set used in the
 * "Formula Editor States" design. Stroke icons inherit `color` via `currentColor`.
 */
/** Overrides every icon accepts. */
interface IconProps {
  /** Width and height in pixels; each icon has its own default. */
  size?: number;
  /**
   * Stroke color, or fill color for a filled icon; defaults to `currentColor`, so the icon follows
   * the text color around it.
   */
  color?: string;
  /** Class for the root `svg` element, so `styled(SomeIcon)` can place it. */
  className?: string;
}

const stroke = (size: number, color: string, className?: string) =>
  ({
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
  } as const);

/**
 * Close mark (an X) for buttons that dismiss the editor, a dialog or the AI explanation, or that
 * clear a filter.
 *
 * @param props - Icon props; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const CloseIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
};

/**
 * Left arrow for the title bar's Back button.
 *
 * @param props - Icon props; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const BackIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  );
};

/**
 * Arrows pointing out to two corners, for the title bar's Expand button.
 *
 * @param props - Icon props; `size` defaults to 15.
 * @returns The icon as an inline SVG element.
 */
export const ExpandIcon = (props: IconProps) => {
  const { size = 15, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
    </svg>
  );
};

/**
 * Arrows pointing in from two corners, for the title bar's Collapse button.
 *
 * @param props - Icon props; `size` defaults to 15.
 * @returns The icon as an inline SVG element.
 */
export const CollapseIcon = (props: IconProps) => {
  const { size = 15, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" />
    </svg>
  );
};

/**
 * Hooked arrow pointing left, for the formula toolbar's Undo button.
 *
 * @param props - Icon props; `size` defaults to 15.
 * @returns The icon as an inline SVG element.
 */
export const UndoIcon = (props: IconProps) => {
  const { size = 15, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M3 8h10a5 5 0 1 1 0 10H7" />
      <path d="M3 8l4-4M3 8l4 4" />
    </svg>
  );
};

/**
 * Hooked arrow pointing right, for the formula toolbar's Redo button.
 *
 * @param props - Icon props; `size` defaults to 15.
 * @returns The icon as an inline SVG element.
 */
export const RedoIcon = (props: IconProps) => {
  const { size = 15, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M21 8H11a5 5 0 1 0 0 10h6" />
      <path d="M21 8l-4-4M21 8l-4 4" />
    </svg>
  );
};

/**
 * Stacked, indented lines for the formula toolbar's Format button.
 *
 * @param props - Icon props; `size` defaults to 15.
 * @returns The icon as an inline SVG element.
 */
export const FormatIcon = (props: IconProps) => {
  const { size = 15, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeLinejoin={undefined}>
      <path d="M4 6h16M8 11h12M8 16h9M4 21h16" />
    </svg>
  );
};

/**
 * Four-point sparkle that marks the AI features: the prompt bar, Generate, Explain and AI
 * suggestions.
 *
 * @param props - Icon props; `size` defaults to 15.
 * @returns The icon as an inline SVG element.
 */
export const SparkleIcon = (props: IconProps) => {
  const { size = 15, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={1.6}>
      <path d="M12 3l1.9 4.6L18.5 9.5 13.9 11.4 12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z" />
    </svg>
  );
};

/**
 * Magnifier that leads the catalog's search boxes.
 *
 * @param props - Icon props; `size` defaults to 13.
 * @returns The icon as an inline SVG element.
 */
export const SearchIcon = (props: IconProps) => {
  const { size = 13, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  );
};

/**
 * Downward chevron for expanded sections and groups, and for drop-down triggers.
 *
 * @param props - Icon props; `size` defaults to 15.
 * @returns The icon as an inline SVG element.
 */
export const ChevronDownIcon = (props: IconProps) => {
  const { size = 15, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={1.8}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
};

/**
 * Rightward chevron for collapsed sections and groups, and for menu entries that open a submenu.
 *
 * @param props - Icon props; `size` defaults to 15.
 * @returns The icon as an inline SVG element.
 */
export const ChevronRightIcon = (props: IconProps) => {
  const { size = 15, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={1.8}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
};

/**
 * Check mark for the selected entry of the aggregation menu.
 *
 * @param props - Icon props; `size` defaults to 14.
 * @returns The icon as an inline SVG element.
 */
export const CheckIcon = (props: IconProps) => {
  const { size = 14, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={2}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
};

/**
 * Bringing a shared definition down into your own formula — "use flattened form".
 *
 * @param props - Icon props; `size` defaults to 13.
 * @returns The icon as an inline SVG element.
 */
export const FlattenIcon = (props: IconProps) => {
  const { size = 13, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={1.8}>
      <path d="M12 4v11" />
      <path d="M7.5 10.5l4.5 4.5 4.5-4.5" />
      <path d="M5 20h14" />
    </svg>
  );
};

/**
 * Funnel for the field chip's Add filter and Edit filter button.
 *
 * @param props - Icon props; `size` defaults to 13.
 * @returns The icon as an inline SVG element.
 */
export const FilterIcon = (props: IconProps) => {
  const { size = 13, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M3 4h18l-7 8v7l-4-2v-5L3 4z" />
    </svg>
  );
};

/**
 * Vertical ellipsis drawn as three small outlined dots. The catalog rows use the filled
 * `MenuDotsIcon` instead, which reads better at their size.
 *
 * @param props - Icon props; `size` defaults to 13.
 * @returns The icon as an inline SVG element.
 */
export const MoreIcon = (props: IconProps) => {
  const { size = 13, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={1.8} strokeLinejoin={undefined}>
      <circle cx="12" cy="6" r="1.2" />
      <circle cx="12" cy="12" r="1.2" />
      <circle cx="12" cy="18" r="1.2" />
    </svg>
  );
};

/**
 * Floppy disk for the buttons that save a shared formula.
 *
 * @param props - Icon props; `size` defaults to 14.
 * @returns The icon as an inline SVG element.
 */
export const SaveIcon = (props: IconProps) => {
  const { size = 14, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={1.6}>
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <path d="M17 21v-8H7v8M7 3v5h8" />
    </svg>
  );
};

/**
 * Pencil for edit actions: renaming a field chip and editing a shared formula.
 *
 * @param props - Icon props; `size` defaults to 14.
 * @returns The icon as an inline SVG element.
 */
export const PencilIcon = (props: IconProps) => {
  const { size = 14, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={1.6}>
      <path d="M17 3l4 4L8 20H4v-4L17 3z" />
    </svg>
  );
};

/**
 * Table grid that heads each table group in the Columns list.
 *
 * @param props - Icon props; `size` defaults to 13.
 * @returns The icon as an inline SVG element.
 */
export const TableIcon = (props: IconProps) => {
  const { size = 13, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 10h18M9 10v10" />
    </svg>
  );
};

/**
 * Calendar that serves as the type badge of date columns in the Columns list.
 *
 * @param props - Icon props; `size` defaults to 10.
 * @returns The icon as an inline SVG element.
 */
export const CalendarIcon = (props: IconProps) => {
  const { size = 10, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M8 3v4M16 3v4" />
    </svg>
  );
};

/**
 * Magnifier with a minus — the "nothing found" mark.
 *
 * @param props - Icon props; `size` defaults to 24.
 * @returns The icon as an inline SVG element.
 */
export const SearchOffIcon = (props: IconProps) => {
  const { size = 24, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M19 19l-3.6-3.6M8 10.5h5" />
    </svg>
  );
};

/**
 * Double chevron — collapse/expand every group.
 *
 * @param props - Icon props; `size` defaults to 15.
 * @returns The icon as an inline SVG element.
 */
export const CollapseAllIcon = (props: IconProps) => {
  const { size = 15, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M7 9l5-5 5 5M7 15l5 5 5-5" />
    </svg>
  );
};

/**
 * Share-style glyph — "where this is used", matching the legacy usage action.
 *
 * @param props - Icon props; `size` defaults to 14.
 * @returns The icon as an inline SVG element.
 */
export const UsageIcon = (props: IconProps) => {
  const { size = 14, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <circle cx="18" cy="5" r="2.4" />
      <circle cx="6" cy="12" r="2.4" />
      <circle cx="18" cy="19" r="2.4" />
      <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
    </svg>
  );
};

/**
 * Filled dots sized to fill their button — outlined 1.2r circles read as specks at this scale.
 *
 * @param props - Icon props; `size` defaults to 20 and `color` fills the dots.
 * @returns The icon as an inline SVG element.
 */
export const MenuDotsIcon = (props: IconProps) => {
  const { size = 20, color = 'currentColor', className } = props;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} className={className}>
      <circle cx="12" cy="5" r="2.1" />
      <circle cx="12" cy="12" r="2.1" />
      <circle cx="12" cy="19" r="2.1" />
    </svg>
  );
};

/**
 * Box with an outgoing arrow, for links that open in a new tab.
 *
 * @param props - Icon props; `size` defaults to 13.
 * @returns The icon as an inline SVG element.
 */
export const ExternalLinkIcon = (props: IconProps) => {
  const { size = 13, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M14 4h6v6M20 4l-8.5 8.5" />
      <path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />
    </svg>
  );
};

/**
 * Trash can for the shared-formula menu's Delete action.
 *
 * @param props - Icon props; `size` defaults to 14.
 * @returns The icon as an inline SVG element.
 */
export const TrashIcon = (props: IconProps) => {
  const { size = 14, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2" />
    </svg>
  );
};

/**
 * Warning triangle that leads error messages, such as a formula error or a failed AI request.
 *
 * @param props - Icon props; `size` defaults to 14.
 * @returns The icon as an inline SVG element.
 */
export const WarningIcon = (props: IconProps) => {
  const { size = 14, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M12 3l9 17H3L12 3z" />
      <path d="M12 9v5M12 17.2v.1" />
    </svg>
  );
};

/**
 * Open circular arc used as the loading spinner. It does not move on its own: callers rotate it
 * with an animation, through `styled(SpinnerIcon)`.
 *
 * @param props - Icon props; `size` defaults to 15.
 * @returns The icon as an inline SVG element.
 */
export const SpinnerIcon = (props: IconProps) => {
  const { size = 15, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={1.8} strokeLinejoin={undefined}>
      <path d="M12 3a9 9 0 1 1-6.4 2.7" />
    </svg>
  );
};
