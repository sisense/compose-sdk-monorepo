type InfoIconProps = {
  fill?: string;
};

/**
 * Circled "i" information icon.
 *
 * @param props - The icon color; defaults to semi-transparent dark gray.
 * @returns The icon as an SVG element.
 */
export default function InfoIcon(props: InfoIconProps) {
  const { fill = 'rgba(38, 46, 61, 0.67)' } = props;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M17.25 12C17.25 14.8995 14.8995 17.25 12 17.25C9.10051 17.25 6.75 14.8995 6.75 12C6.75 9.10051 9.10051 6.75 12 6.75C14.8995 6.75 17.25 9.10051 17.25 12ZM18 12C18 15.3137 15.3137 18 12 18C8.68629 18 6 15.3137 6 12C6 8.68629 8.68629 6 12 6C15.3137 6 18 8.68629 18 12ZM11.625 9.375V10.1239H12.375V9.375H11.625ZM12.375 14.6239V10.8739H11.625V14.6239H12.375Z"
        fill={fill}
      />
    </svg>
  );
}
