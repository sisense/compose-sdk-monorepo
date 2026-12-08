/** @vitest-environment jsdom */
import { isHandledBySparkline, markHandledBySparkline } from './sparkline-handled-events.js';

describe('sparkline handled events', () => {
  it('reports an event as handled once a sparkline point marked it', () => {
    const event = new MouseEvent('click');

    markHandledBySparkline(event);

    expect(isHandledBySparkline(event)).toBe(true);
  });

  it('reports an unmarked event as not handled', () => {
    expect(isHandledBySparkline(new MouseEvent('click'))).toBe(false);
  });

  it('marks only the event it is given, not other events of the same type', () => {
    const marked = new MouseEvent('contextmenu');
    const other = new MouseEvent('contextmenu');

    markHandledBySparkline(marked);

    expect(isHandledBySparkline(other)).toBe(false);
  });

  it('leaves the event free to propagate and keeps its default action', () => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    const parent = document.createElement('div');
    const child = document.createElement('div');
    parent.appendChild(child);
    const parentListener = vi.fn();
    parent.addEventListener('click', parentListener);
    child.addEventListener('click', (nativeEvent) => markHandledBySparkline(nativeEvent));

    child.dispatchEvent(event);

    expect(parentListener).toHaveBeenCalledWith(event);
    expect(isHandledBySparkline(event)).toBe(true);
    expect(event.defaultPrevented).toBe(false);
  });
});
