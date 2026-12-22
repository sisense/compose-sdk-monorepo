type ExclamationMarkBrandIconProps = {
  fill?: string | '#fa5656' | '#1de4eb';
};

/**
 * Filled circle icon with an exclamation mark, used to flag warnings and errors.
 *
 * @param props - The icon color; defaults to semi-transparent dark gray.
 * @returns The icon as an SVG element.
 */
export default function ExclamationMarkBrandIcon(props: ExclamationMarkBrandIconProps) {
  const { fill = 'rgba(38, 46, 61, 0.67)' } = props;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path
        fill={fill}
        d="M11.5 21a8.5 8.5 0 1 1 0-17 8.5 8.5 0 0 1 0 17zM13 8.878c0-1.27-.499-1.896-1.496-1.878C10.501 7.03 10 7.68 10 8.95c0 .737.17 1.647.51 2.731l.318.98c.081.245.14.413.175.503.197.533.376.811.537.835.15.018.314-.248.493-.8.083-.257.161-.512.233-.763.071-.252.146-.503.224-.755.34-1.12.51-2.054.51-2.803zM11.5 18a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"
      ></path>
    </svg>
  );
}
