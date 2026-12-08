import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { REVEAL_WIDGET_ATTRIBUTE, revealWidget } from './reveal-widget.js';

const FRAME_MS = 16;
const VIEWPORT_PX = 800;
const BRAND = '#94f5f0';

type Animate = ReturnType<typeof vi.fn<(keyframes: Keyframe[], options?: unknown) => Animation>>;

let animate: Animate;
let cancels: ReturnType<typeof vi.fn>[];
let runs: Partial<Animation>[];
let scrollIntoView: ReturnType<typeof vi.fn<Element['scrollIntoView']>>;

/** The element methods the tests replace, as the environment defines them (jsdom has no `animate`). */
const nativeMethods = (['animate', 'scrollIntoView'] as const).map(
  (name) => [name, Object.getOwnPropertyDescriptor(Element.prototype, name)] as const,
);

/** A widget whose position follows `tops`, one value per frame, holding the last one. */
function widget(tops: number[], height = 200) {
  const element = document.createElement('div');
  let frame = 0;
  element.getBoundingClientRect = () => {
    const top = tops[Math.min(frame++, tops.length - 1)];
    return { top, bottom: top + height, height } as DOMRect;
  };
  document.body.append(element);
  return element;
}

const ringAnimation = () => animate.mock.calls.find(([keyframes]) => 'boxShadow' in keyframes[0]);
const tintAnimation = () =>
  animate.mock.calls.find(([keyframes]) => 'backgroundColor' in keyframes[0]);

function started<T>(call: T | undefined): T {
  if (call === undefined) throw new Error('The animation has not started');
  return call;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  cancels = [];
  runs = [];
  animate = vi.fn(() => {
    const cancel = vi.fn();
    cancels.push(cancel);
    const animation: Partial<Animation> = { cancel };
    runs.push(animation);
    return animation as Animation;
  });
  scrollIntoView = vi.fn<Element['scrollIntoView']>();
  Element.prototype.animate = animate;
  Element.prototype.scrollIntoView = scrollIntoView;
  vi.stubGlobal('innerHeight', VIEWPORT_PX);
});

afterEach(() => {
  nativeMethods.forEach(([name, descriptor]) =>
    descriptor
      ? Object.defineProperty(Element.prototype, name, descriptor)
      : Reflect.deleteProperty(Element.prototype, name),
  );
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  document.head.innerHTML = '';
});

describe('revealWidget', () => {
  it('scrolls the widget to the centre smoothly', () => {
    revealWidget(widget([300]), { color: BRAND });

    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ behavior: 'smooth', block: 'center' });
  });

  it('starts the highlight once half the widget is in view', () => {
    revealWidget(widget([2000, 1400, 900, 750, 500]), { color: BRAND });

    vi.advanceTimersByTime(FRAME_MS * 4);
    expect(ringAnimation()).toBeUndefined();

    vi.advanceTimersByTime(FRAME_MS);
    expect(ringAnimation()).toBeDefined();
  });

  it('measures a widget taller than the viewport against the viewport', () => {
    revealWidget(widget([-1000], 3000), { color: BRAND });

    vi.advanceTimersByTime(FRAME_MS);
    expect(ringAnimation()).toBeDefined();
  });

  it('starts the highlight when the scroll stops short, at an edge of the dashboard', () => {
    revealWidget(widget([2000, 1500, 1200]), { color: BRAND });

    vi.advanceTimersByTime(FRAME_MS * 5);
    expect(ringAnimation()).toBeUndefined();

    vi.advanceTimersByTime(FRAME_MS);
    expect(ringAnimation()).toBeDefined();
  });

  it('fades the ring in, holds it and fades it out by 2.5 s', () => {
    revealWidget(widget([300]), { color: BRAND });
    vi.advanceTimersByTime(FRAME_MS);

    const [keyframes, options] = started(ringAnimation());
    expect(options).toEqual({ duration: 2500, pseudoElement: '::after' });
    expect(keyframes).toEqual([
      { offset: 0, boxShadow: `inset 0 0 0 5px ${BRAND}00`, easing: 'ease-out' },
      { offset: 350 / 2500, boxShadow: `inset 0 0 0 5px ${BRAND}` },
      { offset: 2200 / 2500, boxShadow: `inset 0 0 0 5px ${BRAND}` },
      { offset: 1, boxShadow: `inset 0 0 0 5px ${BRAND}00` },
    ]);
  });

  it('fades a tint of a quarter of the colour on its own layer in and out with the ring', () => {
    revealWidget(widget([300]), { color: BRAND });
    vi.advanceTimersByTime(FRAME_MS);

    const [keyframes, options] = started(tintAnimation());
    expect(options).toEqual({ duration: 2500, pseudoElement: '::before' });
    expect(keyframes).toEqual([
      { offset: 0, backgroundColor: `${BRAND}00`, easing: 'ease-out' },
      { offset: 350 / 2500, backgroundColor: `${BRAND}40` },
      { offset: 2200 / 2500, backgroundColor: `${BRAND}40` },
      { offset: 1, backgroundColor: `${BRAND}00` },
    ]);
  });

  it('marks the element only while the highlight runs', () => {
    const element = widget([2000, 300]);
    revealWidget(element, { color: BRAND });

    expect(element.hasAttribute(REVEAL_WIDGET_ATTRIBUTE)).toBe(false);
    vi.advanceTimersByTime(FRAME_MS * 2);
    expect(element.hasAttribute(REVEAL_WIDGET_ATTRIBUTE)).toBe(true);

    runs[0].onfinish?.call(runs[0] as Animation, {} as AnimationPlaybackEvent);
    expect(element.hasAttribute(REVEAL_WIDGET_ATTRIBUTE)).toBe(false);
  });

  it('unmarks the element when stopped', () => {
    const element = widget([300]);
    const stop = revealWidget(element, { color: BRAND });
    vi.advanceTimersByTime(FRAME_MS);

    stop();

    expect(element.hasAttribute(REVEAL_WIDGET_ATTRIBUTE)).toBe(false);
  });

  it('adds the rule that draws the layer once, with the page CSP nonce', () => {
    const meta = document.createElement('meta');
    meta.setAttribute('property', 'csp-nonce');
    meta.setAttribute('content', 'n0nce');
    document.head.append(meta);

    revealWidget(widget([300]), { color: BRAND });
    revealWidget(widget([300]), { color: BRAND });

    const rules = document.head.querySelectorAll<HTMLStyleElement>(
      `style[${REVEAL_WIDGET_ATTRIBUTE}-rule]`,
    );
    expect(rules).toHaveLength(1);
    expect(rules[0].nonce).toBe('n0nce');
    expect(rules[0].textContent).toContain(`[${REVEAL_WIDGET_ATTRIBUTE}]::after`);
    expect(rules[0].textContent).toContain('mix-blend-mode: darken');
  });

  it('jumps and holds a still ring when the user prefers reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
    revealWidget(widget([300]), { color: BRAND });
    vi.advanceTimersByTime(FRAME_MS);

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'center' });
    expect(started(ringAnimation())[0]).toEqual([
      { boxShadow: `inset 0 0 0 5px ${BRAND}` },
      { boxShadow: `inset 0 0 0 5px ${BRAND}` },
    ]);
    expect(tintAnimation()).toBeUndefined();
  });

  it('ends the previous highlight when another widget is revealed', () => {
    revealWidget(widget([300]), { color: BRAND });
    vi.advanceTimersByTime(FRAME_MS);
    const previous = [...cancels];

    revealWidget(widget([300]), { color: BRAND });

    expect(previous.length).toBeGreaterThan(0);
    previous.forEach((cancel) => expect(cancel).toHaveBeenCalled());
  });

  it('never highlights once stopped while still scrolling', () => {
    const stop = revealWidget(widget([2000, 1500, 1000, 700]), { color: BRAND });
    vi.advanceTimersByTime(FRAME_MS);

    stop();
    vi.advanceTimersByTime(FRAME_MS * 10);

    expect(animate).not.toHaveBeenCalled();
  });
});
