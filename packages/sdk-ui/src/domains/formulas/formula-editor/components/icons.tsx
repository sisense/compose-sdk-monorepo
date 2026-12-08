/**
 * Inline SVG icons for the formula editor, matching the Sisense DS line-icon set used in the
 * "Formula Editor States" design. Stroke icons inherit `color` via `currentColor`.
 */
import { COLUMN_TYPE_ICON_SHAPES, columnTypeIconKey } from '../core/column-type-icons';
import type { FormulaColumn } from '../types';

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
  /** A drawn icon's line, where it must match a lighter one beside it; 1.7 by default. */
  weight?: number;
}

const stroke = (size: number, color: string, className?: string, weight = 1.7) =>
  ({
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: weight,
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
 * Pencil — the design system's "Edit" icon at 16px, as exported. Filled, not stroked, so it takes
 * `color` as its fill.
 *
 * @param props - Icon props; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const EditIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill={color}
        d="M10.61 0.751663C10.7442 0.746583 10.8806 0.793726 10.9831 0.896194L15.1383 5.05147C15.3331 5.24672 15.3333 5.56337 15.1383 5.7585L5.79361 15.1023C5.69993 15.1959 5.57257 15.2486 5.4401 15.2487H1.21549C1.08307 15.2487 0.955695 15.1958 0.861975 15.1023C0.768424 15.0086 0.715576 14.8811 0.71549 14.7487V10.4987C0.715588 10.3651 0.769765 10.2371 0.864904 10.1433L10.2389 0.894241C10.3414 0.793133 10.4767 0.746412 10.61 0.751663ZM1.71549 10.7087V14.2487H5.23307L11.8014 7.68038L8.31608 4.19502L1.71549 10.7087ZM9.02799 3.49287L12.5085 6.97334L14.0778 5.40498L10.6071 1.93428L9.02799 3.49287Z"
      />
    </svg>
  );
};

/**
 * Lines that wrap onto a new one — for the formula toolbar's Format button, which puts the formula's
 * arguments on lines of their own.
 *
 * @param props - Icon props; `size` defaults to 15.
 * @returns The icon as an inline SVG element.
 */
export const FormatIcon = (props: IconProps) => {
  const { size = 15, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M3 6h18" />
      <path d="M3 12h14.5a3 3 0 0 1 0 6H13" />
      <path d="M15.5 15.5L13 18l2.5 2.5" />
      <path d="M3 18h6" />
    </svg>
  );
};

/**
 * "fx" mark — Sisense Design System 2.0's fx icon — that marks a function or a formula: in the
 * catalog lists, the cards, the suggestions and wherever a formula is named. The design system
 * draws it in two sizes: from 24px up its 24px variant, below that its 16px one.
 *
 * @param props - Icon props; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const FxIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  const isLarge = size >= 24;
  const strokes: readonly string[] = isLarge ? FX_ICON_24_STROKES : FX_ICON_STROKES;
  return (
    <svg
      width={size}
      height={size}
      viewBox={isLarge ? FX_ICON_24_VIEW_BOX : FX_ICON_VIEW_BOX}
      fill="none"
      stroke={color}
      strokeWidth={FX_ICON_STROKE_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {strokes.map((d) => (
        <path key={d} d={d} style={FX_ICON_PATH_STYLE} />
      ))}
    </svg>
  );
};

/**
 * Inline, so a container's `svg path { fill }` rule — the data browser's, a host's — cannot fill
 * the open f: the mark is lines only.
 */
const FX_ICON_PATH_STYLE = { fill: 'none' } as const;

/**
 * {@link FxIcon}'s strokes on its 16px grid — the f, its bar, then the x — so the formula's
 * autocomplete, which draws plain DOM, draws the same mark.
 */
export const FX_ICON_STROKES = [
  'M2 13.5901C3.6602 14.8671 6.1036 14.0328 6.3335 11.9554L6.8702 7.0175L7.1848 4.1228C7.413 2.0455 10.0455 1.1686 11.7056 2.4456',
  'M2.9535 7.0175H10.1051',
  'M11.024 9.7419L13.8675 14.8501M14.4294 9.7419L10.462 14.8501',
] as const;

/** {@link FxIcon}'s grid, for the same mark drawn as plain DOM. */
export const FX_ICON_VIEW_BOX = '0 0 16 16';

/** {@link FxIcon}'s 24px variant, on its own 24px grid: the mark the design system draws for a 24px slot. */
const FX_ICON_24_STROKES = [
  'M4.3101 18.52C6.2601 20.02 9.1301 19.04 9.4001 16.6L10.0305 10.8L10.4001 7.4C10.6681 4.96 13.7601 3.93 15.7101 5.43',
  'M5.4301 10.8H13.8301',
  'M14.9999 14L18.3399 20M18.9999 14L14.3399 20',
] as const;

const FX_ICON_24_VIEW_BOX = '0 0 24 24';

/** {@link FxIcon}'s stroke width: the design system's 1.1px line, the same in both variants. */
export const FX_ICON_STROKE_WIDTH = 1.1;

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
 * Leftward chevron, for the button that pages back — a function card's previous form.
 *
 * @param props - Icon props; `size` defaults to 15.
 * @returns The icon as an inline SVG element.
 */
export const ChevronLeftIcon = (props: IconProps) => {
  const { size = 15, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={1.8}>
      <path d="M15 6l-6 6 6 6" />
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
 * The design system's Save icon — a bookmark — for the buttons that save a shared formula.
 *
 * @param props - Icon props; `size` defaults to 16, the icon's own size.
 * @returns The icon as an inline SVG element.
 */
export const SaveIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        fill={color}
        d="M11.7646 0C12.8166 6.78797e-05 13.6691 0.85247 13.6691 1.9045V15.0363C13.6688 15.8408 12.7403 16.2897 12.1094 15.7903L9.15184 13.4494C8.47361 12.9126 7.51544 12.9126 6.83722 13.4494L3.87964 15.7903L3.87867 15.7913L3.75885 15.8721L3.75787 15.8731C3.13599 16.2321 2.32028 15.7905 2.32 15.0363V1.9045C2.32 0.852428 3.17243 0 4.2245 0H11.7646ZM4.2245 0.981961C3.71499 0.981961 3.30196 1.39499 3.30196 1.9045V14.9944L6.22641 12.6798C7.262 11.8599 8.72603 11.86 9.76167 12.6798L12.6871 14.9944V1.9045C12.6871 1.39503 12.274 0.982029 11.7646 0.981961H4.2245Z"
      />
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
  const { size = 14, color = 'currentColor', className, weight = 1.6 } = props;
  return (
    <svg {...stroke(size, color, className, weight)}>
      <path d="M17 3l4 4L8 20H4v-4L17 3z" />
    </svg>
  );
};

/**
 * A bin drawn in line, for the light icons beside it: remove something here — a token's filter.
 *
 * @param props - Icon props; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const BinIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className, weight } = props;
  return (
    <svg {...stroke(size, color, className, weight)}>
      <path d="M4 7h16M9 7V4.5h6V7M6 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5L18 7M10 11v6M14 11v6" />
    </svg>
  );
};

/**
 * A plus: add something here — a token's filter.
 *
 * @param props - Icon props; `size` defaults to 14.
 * @returns The icon as an inline SVG element.
 */
export const PlusIcon = (props: IconProps) => {
  const { size = 14, color = 'currentColor', className, weight } = props;
  return (
    <svg {...stroke(size, color, className, weight)}>
      <path d="M12 5v14M5 12h14" />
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
 * A data source: a cube in outline, drawn as the table beside it is.
 *
 * @param props - Icon props; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const DataSourceIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M12 2.8l8.2 4.6v9.2L12 21.2l-8.2-4.6V7.4L12 2.8z" />
      <path d="M3.8 7.4L12 12l8.2-4.6M12 12v9.2" />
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
 * A text cursor in a field: rename what is named here.
 *
 * @param props - Icon props; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const RenameIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={1.3}>
      <path d="M14 7h6a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-6M6 7H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
      <path d="M10 5v14M8 5h4M8 19h4" />
    </svg>
  );
};

/**
 * A chain link broken, the break marked: Detach, which puts a shared formula's definition in the formula in
 * place of the link to it.
 *
 * @param props - Icon props; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const UnlinkIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" className={className} aria-hidden="true">
      <path
        fill={color}
        d="M198.63,57.37a32,32,0,0,0-45.19-.06L141.79,69.52a8,8,0,0,1-11.58-11l11.72-12.29a1.59,1.59,0,0,1,.13-.13,48,48,0,0,1,67.88,67.88,1.59,1.59,0,0,1-.13.13l-12.29,11.72a8,8,0,0,1-11-11.58l12.21-11.65A32,32,0,0,0,198.63,57.37ZM114.21,186.48l-11.65,12.21a32,32,0,0,1-45.25-45.25l12.21-11.65a8,8,0,0,0-11-11.58L46.19,141.93a1.59,1.59,0,0,0-.13.13,48,48,0,0,0,67.88,67.88,1.59,1.59,0,0,0,.13-.13l11.72-12.29a8,8,0,1,0-11.58-11ZM216,152H192a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16ZM40,104H64a8,8,0,0,0,0-16H40a8,8,0,0,0,0,16Zm120,80a8,8,0,0,0-8,8v24a8,8,0,0,0,16,0V192A8,8,0,0,0,160,184ZM96,72a8,8,0,0,0,8-8V40a8,8,0,0,0-16,0V64A8,8,0,0,0,96,72Z"
      />
    </svg>
  );
};

/**
 * Two sliders — a shared formula row's Manage button.
 *
 * @param props - Icon props; `size` defaults to 14.
 * @returns The icon as an inline SVG element.
 */
export const ManageIcon = (props: IconProps) => {
  const { size = 14, color = 'currentColor', className, weight } = props;
  return (
    <svg {...stroke(size, color, className, weight)}>
      <path d="M20 7h-9M14 17H5" />
      <circle cx="17" cy="17" r="3" />
      <circle cx="7" cy="7" r="3" />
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
 * Box with an outgoing arrow, for links that open in a new tab — Lucide's
 * `square-arrow-out-up-right` (ISC), drawn with a 1px line.
 *
 * @param props - Icon props; `size` defaults to 13.
 * @returns The icon as an inline SVG element.
 */
export const ExternalLinkIcon = (props: IconProps) => {
  const { size = 13, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={1}>
      {/* A 1px line at any size, as the Used in list's other icons: not scaled with the icon. */}
      <path
        d="M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6"
        vectorEffect="non-scaling-stroke"
      />
      <path d="m21 3-9 9" vectorEffect="non-scaling-stroke" />
      <path d="M15 3h6v6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};

/**
 * The design system's Delete icon — a trash can — for the Delete action.
 *
 * @param props - Icon props; `size` defaults to 16, the icon's own size.
 * @returns The icon as an inline SVG element.
 */
export const TrashIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        fill={color}
        d="M6 6.5V11.5C6 11.7761 6.22386 12 6.5 12C6.77614 12 7 11.7761 7 11.5V6.5C7 6.22386 6.77614 6 6.5 6C6.22386 6 6 6.22386 6 6.5ZM9 11.5V6.5C9 6.22386 9.22386 6 9.5 6C9.77614 6 10 6.22386 10 6.5V11.5C10 11.7761 9.77614 12 9.5 12C9.22386 12 9 11.7761 9 11.5Z"
      />
      <path
        fill={color}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9 1H7C5.89543 1 5 1.89543 5 3H2.5C2.22386 3 2 3.22386 2 3.5C2 3.77614 2.22386 4 2.5 4H3V12.5C3 13.8807 4.11929 15 5.5 15H10.5C11.8807 15 13 13.8807 13 12.5V4H13.5C13.7761 4 14 3.77614 14 3.5C14 3.22386 13.7761 3 13.5 3H11C11 1.89543 10.1046 1 9 1ZM4 4V12.5C4 13.3284 4.67157 14 5.5 14H10.5C11.3284 14 12 13.3284 12 12.5V4H4ZM10 3H6C6 2.44772 6.44772 2 7 2H9C9.55228 2 10 2.44772 10 3Z"
      />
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
 * Dashboard — four panels — marking a dashboard in a shared formula's Used in list. Drawn with a
 * 1px line at any size, as the design system's Graph beside it in that list is.
 *
 * @param props - Icon props; `size` defaults to 14.
 * @returns The icon as an inline SVG element.
 */
export const DashboardIcon = (props: IconProps) => {
  const { size = 14, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)} strokeWidth={1}>
      {/* Not inherited, so on each shape: the 1px line is not scaled with the icon. */}
      <rect x="3.5" y="3.5" width="7" height="8.5" rx="1" vectorEffect="non-scaling-stroke" />
      <rect x="13.5" y="3.5" width="7" height="5" rx="1" vectorEffect="non-scaling-stroke" />
      <rect x="13.5" y="11.5" width="7" height="9" rx="1" vectorEffect="non-scaling-stroke" />
      <rect x="3.5" y="15" width="7" height="5.5" rx="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};

/**
 * Widget — the design system's "Graph" icon at 16px, as exported: three bars, each a 1px outline.
 * Filled, not stroked, so it takes `color` as its fill. Marks a widget in a shared formula's Used in
 * list.
 *
 * @param props - Icon props; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const WidgetIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill={color}
        d="M5 9C5 8.44772 4.55228 8 4 8H2C1.44772 8 1 8.44772 1 9V14H5V9ZM2 13V9.5C2 9.22386 2.22386 9 2.5 9H3.5C3.77614 9 4 9.22386 4 9.5V13H2Z"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill={color}
        d="M10 3C10 2.44772 9.55229 2 9 2H7C6.44772 2 6 2.44772 6 3V14H10V3ZM7 13V3.5C7 3.22386 7.22386 3 7.5 3H8.5C8.77614 3 9 3.22386 9 3.5V13H7Z"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill={color}
        d="M15 7C15 6.44772 14.5523 6 14 6H12C11.4477 6 11 6.44772 11 7V14H15V7ZM12 13V7.5C12 7.22386 12.2239 7 12.5 7H13.5C13.7761 7 14 7.22386 14 7.5V13H12Z"
      />
    </svg>
  );
};

/**
 * Alert — a bell — marking an alert in a shared formula's Used in list.
 *
 * @param props - Icon props; `size` defaults to 14.
 * @returns The icon as an inline SVG element.
 */
export const AlertIcon = (props: IconProps) => {
  const { size = 14, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M6.5 9a5.5 5.5 0 0111 0c0 6 2.5 8 2.5 8H4s2.5-2 2.5-8" />
      <path d="M10.3 20.5a1.9 1.9 0 003.4 0" />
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

/**
 * Σ — a measure, worked out across many rows: the type card on Create formula.
 *
 * @param props - Icon props; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const MeasureIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M17.5 5H6.5l6 7-6 7h11" />
    </svg>
  );
};

/**
 * A ruler at a slant — a calculated dimension, a measure of each row to group by: the type card on
 * Create formula.
 *
 * @param props - Icon props; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const CalculatedDimensionIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <g transform="rotate(-45 12 12)">
        <rect x="2.5" y="8" width="19" height="8" rx="1.5" />
        <path d="M6.5 8v3M10 8v4.5M13.5 8v3M17 8v4.5" />
      </g>
    </svg>
  );
};

/**
 * A lightning bolt — a Live model in the data source list.
 *
 * @param props - Icon props; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const LiveIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg {...stroke(size, color, className)}>
      <path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z" />
    </svg>
  );
};

/**
 * A column's data-type icon from the design system — Text, Numerical or Date (a measure reads as a
 * number) — at 16px, as the Fx icon beside the functions is.
 *
 * @param props - Icon props, plus the column's `type`; `size` defaults to 16.
 * @returns The icon as an inline SVG element.
 */
export const ColumnTypeIcon = (props: IconProps & { type: FormulaColumn['type'] }) => {
  const { type, size = 16, color = 'currentColor', className } = props;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {COLUMN_TYPE_ICON_SHAPES[columnTypeIconKey(type)].map(({ d, evenOdd }) => (
        <path
          key={d}
          d={d}
          fill={color}
          fillRule={evenOdd ? 'evenodd' : undefined}
          clipRule={evenOdd ? 'evenodd' : undefined}
        />
      ))}
    </svg>
  );
};

/**
 * The design system's LineDown chevron (Sisense Design System 2.0.0) at 16px — the product's mark
 * for what opens or closes: a group, a menu.
 *
 * @param props - Icon props; `size` defaults to 16 and `color` fills the chevron.
 * @returns The icon as an inline SVG element.
 */
export const LineDownIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        fill={color}
        d="M8.00001 8.84083L11.1747 6.12107C11.3844 5.94142 11.7001 5.96578 11.8797 6.17549C12.0594 6.3852 12.035 6.70084 11.8253 6.8805L8.32531 9.87894C8.1381 10.0393 7.86192 10.0393 7.67471 9.87894L4.17471 6.8805C3.965 6.70084 3.94064 6.3852 4.1203 6.17549C4.29995 5.96578 4.6156 5.94142 4.82531 6.12107L8.00001 8.84083Z"
      />
    </svg>
  );
};

/**
 * The design system's Duplicate icon — two overlapping sheets.
 *
 * @param props - Icon props; `size` defaults to 16, the icon's own size.
 * @returns The icon as an inline SVG element.
 */
export const CopyIcon = (props: IconProps) => {
  const { size = 16, color = 'currentColor', className } = props;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        fill={color}
        d="M13.5 0C14.8807 0 16 1.11929 16 2.5V10.5C16 11.8807 14.8807 13 13.5 13H13V13.5C13 14.8807 11.8807 16 10.5 16H2.5C1.11948 15.9998 3.29779e-05 14.8806 0 13.5V5.5C1.28842e-07 4.11941 1.11946 3.0002 2.5 3H3V2.5C3 1.11941 4.11946 0.000197899 5.5 0H13.5ZM2.5 4C1.67174 4.0002 1 4.67169 1 5.5V13.5C1.00003 14.3283 1.67176 14.9998 2.5 15H10.5C11.3284 15 12 14.3284 12 13.5V5.5C12 4.67157 11.3284 4 10.5 4H2.5ZM5.5 1C4.67174 1.0002 4 1.67169 4 2.5V3H10.5C11.8807 3 13 4.11929 13 5.5V12H13.5C14.3284 12 15 11.3284 15 10.5V2.5C15 1.67157 14.3284 1 13.5 1H5.5Z"
      />
    </svg>
  );
};
