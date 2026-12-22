type ThreeDotsIconProps = {
  fill?: string;
};

/**
 * Vertical three-dots icon for opening a menu.
 *
 * @param props - The icon color; defaults to semi-transparent dark gray.
 * @returns The icon as an SVG element.
 */
export default function ThreeDotsIcon(props: ThreeDotsIconProps) {
  const { fill = 'rgba(38, 46, 61, 0.67)' } = props;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M11 7C11 6.44772 11.4477 6 12 6C12.5523 6 13 6.44772 13 7C13 7.55228 12.5523 8 12 8C11.4477 8 11 7.55228 11 7ZM11 12C11 11.4477 11.4477 11 12 11C12.5523 11 13 11.4477 13 12C13 12.5523 12.5523 13 12 13C11.4477 13 11 12.5523 11 12ZM12 16C11.4477 16 11 16.4477 11 17C11 17.5523 11.4477 18 12 18C12.5523 18 13 17.5523 13 17C13 16.4477 12.5523 16 12 16Z"
        fill={fill}
      />
    </svg>
  );
}
