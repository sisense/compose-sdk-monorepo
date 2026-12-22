import { render } from '@testing-library/react';

import MsgIcon from './msg-icon.js';

describe('MsgIcon', () => {
  it('renders the SVG with hyphenated stroke attributes', () => {
    const { container } = render(<MsgIcon />);
    const svg = container.querySelector('svg');

    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('stroke')).toBe('currentColor');
    expect(svg?.getAttribute('fill')).toBe('none');
    expect(svg?.getAttribute('stroke-width')).toBe('2');
    expect(svg?.getAttribute('stroke-linecap')).toBe('round');
    expect(svg?.getAttribute('stroke-linejoin')).toBe('round');
  });
});
