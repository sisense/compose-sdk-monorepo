import type { FormulaColumn } from '../types';

/** One filled shape of a 16px icon: its path data, and whether it is cut out with the even-odd rule. */
export interface IconShape {
  d: string;
  evenOdd?: boolean;
}

/**
 * The design system's data-type icons at 16px (Sisense Design System 2.0.0: Text, Numerical, Date),
 * as their filled shapes, so the right panel's React icons and the editor's autocomplete (plain DOM)
 * draw the same marks.
 */
export const COLUMN_TYPE_ICON_SHAPES: Record<
  'text' | 'numeric' | 'datetime',
  readonly IconShape[]
> = {
  text: [
    // An A in the design system's box (its own Text icon has a T): the A of a string.
    {
      d: 'M4.3 12L7.45 4H8.55L11.7 12H10.6L9.75 9.8H6.25L5.4 12H4.3ZM6.65 8.8H9.35L8 5.4L6.65 8.8Z',
      evenOdd: true,
    },
    {
      d: 'M13 1C14.1046 1 15 1.89543 15 3V13C15 14.1046 14.1046 15 13 15H3C1.89543 15 1 14.1046 1 13V3C1 1.89543 1.89543 1 3 1H13ZM3 2C2.44772 2 2 2.44772 2 3V13C2 13.5523 2.44772 14 3 14H13C13.5523 14 14 13.5523 14 13V3C14 2.44772 13.5523 2 13 2H3Z',
      evenOdd: true,
    },
  ],
  numeric: [
    {
      d: 'M10.6377 4.01953C10.903 4.09555 11.0563 4.37231 10.9805 4.6377L10.5908 6H11.5C11.7761 6 11.9999 6.22391 12 6.5C11.9999 6.77609 11.7761 7 11.5 7H10.3057L9.73438 9H10.5C10.7761 9 10.9999 9.22391 11 9.5C10.9999 9.77609 10.7761 10 10.5 10H9.44824L8.98047 11.6377C8.90445 11.903 8.62769 12.0563 8.3623 11.9805C8.09708 11.9044 7.94378 11.6276 8.01953 11.3623L8.40918 10H6.44824L5.98047 11.6377C5.90445 11.903 5.62769 12.0563 5.3623 11.9805C5.09708 11.9044 4.94378 11.6276 5.01953 11.3623L5.40918 10H4.5C4.2239 10 4.00007 9.77609 4 9.5C4.00007 9.22391 4.2239 9 4.5 9H5.69434L6.26562 7H5.5C5.2239 7 5.00007 6.77609 5 6.5C5.00007 6.22391 5.2239 6 5.5 6H6.55176L7.01953 4.3623C7.0956 4.0971 7.37235 3.94372 7.6377 4.01953C7.90298 4.09555 8.05629 4.37231 7.98047 4.6377L7.59082 6H9.55176L10.0195 4.3623C10.0956 4.0971 10.3723 3.94372 10.6377 4.01953ZM6.73438 9H8.69434L9.26562 7H7.30566L6.73438 9Z',
      evenOdd: true,
    },
    {
      d: 'M13 1C14.1046 1 15 1.89543 15 3V13C15 14.1046 14.1046 15 13 15H3C1.89543 15 1 14.1046 1 13V3C1 1.89543 1.89543 1 3 1H13ZM3 2C2.44772 2 2 2.44772 2 3V13C2 13.5523 2.44772 14 3 14H13C13.5523 14 14 13.5523 14 13V3C14 2.44772 13.5523 2 13 2H3Z',
      evenOdd: true,
    },
  ],
  datetime: [
    {
      d: 'M11.5 12C11.7761 12 12 12.2239 12 12.5C12 12.7761 11.7761 13 11.5 13H4.5C4.22386 13 4 12.7761 4 12.5C4 12.2239 4.22386 12 4.5 12H11.5Z',
    },
    {
      d: 'M11.5 10C11.7761 10 12 10.2239 12 10.5C12 10.7761 11.7761 11 11.5 11H4.5C4.22386 11 4 10.7761 4 10.5C4 10.2239 4.22386 10 4.5 10H11.5Z',
    },
    {
      d: 'M11.5 8C11.7761 8 12 8.22386 12 8.5C12 8.77614 11.7761 9 11.5 9H4.5C4.22386 9 4 8.77614 4 8.5C4 8.22386 4.22386 8 4.5 8H11.5Z',
    },
    {
      d: 'M10.5 0C10.7761 0 11 0.223858 11 0.5V2H13C14.1046 2 15 2.89543 15 4V14C15 15.1046 14.1046 16 13 16H3C1.89543 16 1 15.1046 1 14V4C1 2.89543 1.89543 2 3 2H5V0.5C5 0.223858 5.22386 0 5.5 0C5.77614 0 6 0.223858 6 0.5V2H10V0.5C10 0.223858 10.2239 0 10.5 0ZM2 14C2 14.5523 2.44772 15 3 15H13C13.5523 15 14 14.5523 14 14V6H2V14ZM3 3C2.44772 3 2 3.44772 2 4V5H14V4C14 3.44772 13.5523 3 13 3H11V3.5C11 3.77614 10.7761 4 10.5 4C10.2239 4 10 3.77614 10 3.5V3H6V3.5C6 3.77614 5.77614 4 5.5 4C5.22386 4 5 3.77614 5 3.5V3H3Z',
      evenOdd: true,
    },
  ],
};

/**
 * Which of the design system's data-type icons stands for a column's type. A measure is a number, so
 * it takes the numeric one.
 *
 * @param type - The column's type.
 * @returns The icon's key in {@link COLUMN_TYPE_ICON_SHAPES}.
 */
export const columnTypeIconKey = (
  type: FormulaColumn['type'],
): keyof typeof COLUMN_TYPE_ICON_SHAPES =>
  type === 'text' ? 'text' : type === 'datetime' ? 'datetime' : 'numeric';
