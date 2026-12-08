/** @vitest-environment jsdom */
import { render, screen } from '@testing-library/react';

import { ERROR_COLOR } from '@/shared/const';

import { Input } from './input.js';

const toRgb = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
};

describe('Input', () => {
  it('paints the border in the error color and shows the message on error', () => {
    render(<Input aria-label="value" error="Wrong value" />);

    expect(getComputedStyle(screen.getByLabelText('value')).borderTopColor).toBe(
      toRgb(ERROR_COLOR),
    );
    expect(screen.getByText('Wrong value')).toBeInTheDocument();
  });

  it('keeps the theme border without an error', () => {
    render(<Input aria-label="value" />);

    expect(getComputedStyle(screen.getByLabelText('value')).borderTopColor).not.toBe(
      toRgb(ERROR_COLOR),
    );
  });

  it('drops the right padding of a number input', () => {
    render(<Input aria-label="value" type="number" />);

    expect(getComputedStyle(screen.getByLabelText('value')).paddingRight).toBe('0px');
  });

  it('does not pass the error flag to the input element', () => {
    render(<Input aria-label="value" error />);

    expect(screen.getByLabelText('value')).not.toHaveAttribute('hasError');
    expect(screen.getByLabelText('value')).not.toHaveAttribute('haserror');
  });
});
