import { StrictMode } from 'react';

import { render } from '@testing-library/react';

import { useElementWidth } from './use-element-width';

const Measured = () => {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  return <div ref={ref}>{width}</div>;
};

const observers = () =>
  vi
    .mocked(ResizeObserver)
    .mock.results.map(
      (result) =>
        result.value as { observe: ReturnType<typeof vi.fn>; disconnect: ReturnType<typeof vi.fn> },
    );

describe('useElementWidth', () => {
  beforeEach(() => {
    vi.mocked(ResizeObserver).mockClear();
  });

  it('keeps observing the element after strict mode replays its effects', () => {
    render(
      <StrictMode>
        <Measured />
      </StrictMode>,
    );

    const latest = observers().at(-1);
    expect(latest?.observe).toHaveBeenCalledTimes(1);
    expect(latest?.disconnect).not.toHaveBeenCalled();
  });

  it('stops observing when the element goes', () => {
    const { unmount } = render(<Measured />);

    unmount();

    expect(observers()).toHaveLength(1);
    expect(observers()[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
