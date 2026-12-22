import { render } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';

import { HookWrapperComponent } from './hook-wrapper-component.js';

type Result = { value: string } | null;

const objectFor = (() => {
  const cache = new Map<string, { value: string }>();
  return (value: string) => {
    const cached = cache.get(value);
    if (cached) return cached;
    const created = { value };
    cache.set(value, created);
    return created;
  };
})();

const useTestHook = (value: string | null): Result => (value === null ? null : objectFor(value));

describe('HookWrapperComponent', () => {
  it('calls the hook with the given params and reports the first result', () => {
    const hook = vi.fn(useTestHook);
    const onResult = vi.fn();

    render(<HookWrapperComponent hook={hook} params={['first']} onResult={onResult} />);

    expect(hook).toHaveBeenCalledWith('first');
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(objectFor('first'));
  });

  it('reports a result only when it differs by reference from the previous one', () => {
    const onResult = vi.fn();
    const { rerender } = render(
      <HookWrapperComponent hook={useTestHook} params={['a']} onResult={onResult} />,
    );

    rerender(<HookWrapperComponent hook={useTestHook} params={['a']} onResult={onResult} />);
    expect(onResult).toHaveBeenCalledTimes(1);

    rerender(<HookWrapperComponent hook={useTestHook} params={['b']} onResult={onResult} />);
    expect(onResult).toHaveBeenCalledTimes(2);
    expect(onResult).toHaveBeenLastCalledWith(objectFor('b'));
  });

  it('does not re-report the same result to a new onResult callback', () => {
    const firstOnResult = vi.fn();
    const secondOnResult = vi.fn();
    const { rerender } = render(
      <HookWrapperComponent hook={useTestHook} params={['a']} onResult={firstOnResult} />,
    );

    rerender(<HookWrapperComponent hook={useTestHook} params={['a']} onResult={secondOnResult} />);
    expect(secondOnResult).not.toHaveBeenCalled();

    rerender(<HookWrapperComponent hook={useTestHook} params={['b']} onResult={secondOnResult} />);
    expect(secondOnResult).toHaveBeenCalledWith(objectFor('b'));
    expect(firstOnResult).toHaveBeenCalledTimes(1);
  });

  it('does not report an initial null result, but reports a later change to null', () => {
    const onResult = vi.fn();
    const { rerender } = render(
      <HookWrapperComponent hook={useTestHook} params={[null]} onResult={onResult} />,
    );
    expect(onResult).not.toHaveBeenCalled();

    rerender(<HookWrapperComponent hook={useTestHook} params={['a']} onResult={onResult} />);
    rerender(<HookWrapperComponent hook={useTestHook} params={[null]} onResult={onResult} />);

    expect(onResult).toHaveBeenCalledTimes(2);
    expect(onResult).toHaveBeenLastCalledWith(null);
  });

  it('renders nothing', () => {
    const { container } = render(
      <HookWrapperComponent hook={useTestHook} params={['a']} onResult={vi.fn()} />,
    );

    expect(container.innerHTML).toBe('');
  });
});
