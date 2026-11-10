import { getNonceFromMetaTag } from '@/infra/contexts/emotion-cache-provider/utils.js';
import { applyOpacity } from '@/shared/utils/color/index.js';

/** Highlight timeline, in milliseconds from its start. */
const FADE_IN_MS = 350;
const HOLD_UNTIL_MS = 4500;
const FADE_OUT_MS = 300;

const RING_PX = 5;
const TINT_SHARE = 0.25;

/** Share of the widget, or of the viewport for a widget taller than it, that starts the highlight. */
const VISIBLE_SHARE = 0.5;
/** Frames without movement after which the scroll counts as finished, as when it stops at an edge. */
const SETTLED_FRAMES = 3;
const MAX_WAIT_MS = 2000;

/** Marks the element being highlighted; the page rule below draws its two layers. */
export const REVEAL_WIDGET_ATTRIBUTE = 'data-csdk-reveal-widget';

/**
 * The highlight layers, laid over the element's content: `::after` draws the ring inside the edges,
 * where no scrolling ancestor can clip it; `::before` draws the tint, blended with `darken` so it
 * colours the light background while the darker or more saturated content keeps its colours. The
 * element itself becomes a stacking context, so the layers cover its content without rising above
 * anything outside it, and the blend reads only its content.
 */
const REVEAL_WIDGET_RULE = `[${REVEAL_WIDGET_ATTRIBUTE}] { isolation: isolate; }
[${REVEAL_WIDGET_ATTRIBUTE}]::before,
[${REVEAL_WIDGET_ATTRIBUTE}]::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}
[${REVEAL_WIDGET_ATTRIBUTE}]::before { z-index: 2147483646; mix-blend-mode: darken; }
[${REVEAL_WIDGET_ATTRIBUTE}]::after { z-index: 2147483647; }`;

let cancelCurrent: (() => void) | undefined;

/**
 * Options of {@link revealWidget}.
 *
 * @sisenseInternal
 */
export type RevealWidgetOptions = {
  /** Highlight colour — the brand colour of the host. */
  color: string;
};

/** Marks the page's `<style>` that holds {@link REVEAL_WIDGET_RULE}. */
const REVEAL_WIDGET_RULE_ATTRIBUTE = `${REVEAL_WIDGET_ATTRIBUTE}-rule`;

/** Adds the rule that draws the highlight layer, once per document. */
function ensureRevealWidgetRule() {
  if (document.head.querySelector(`style[${REVEAL_WIDGET_RULE_ATTRIBUTE}]`)) return;
  const style = document.createElement('style');
  style.setAttribute(REVEAL_WIDGET_RULE_ATTRIBUTE, '');
  const nonce = getNonceFromMetaTag();
  if (nonce) style.nonce = nonce;
  style.textContent = REVEAL_WIDGET_RULE;
  document.head.append(style);
}

function visibleShare(rect: DOMRect): number {
  const viewport = window.innerHeight || document.documentElement.clientHeight;
  const visible = Math.max(0, Math.min(rect.bottom, viewport) - Math.max(rect.top, 0));
  return visible / Math.max(1, Math.min(rect.height, viewport));
}

function ring(px: number, color: string): string {
  return `inset 0 0 0 ${px}px ${color}`;
}

const DURATION_MS = HOLD_UNTIL_MS + FADE_OUT_MS;

/**
 * Fades a property in, holds it and fades it out, over the highlight.
 * @param property - Animated CSS property, in camel case.
 * @param solid - Value while held.
 * @param clear - Value at the start and the end.
 * @returns Keyframes for the whole highlight.
 */
function fadeInAndOut(property: string, solid: string, clear: string): Keyframe[] {
  const at = (ms: number) => ms / DURATION_MS;
  return [
    { offset: 0, [property]: clear, easing: 'ease-out' },
    { offset: at(FADE_IN_MS), [property]: solid },
    { offset: at(HOLD_UNTIL_MS), [property]: solid },
    { offset: 1, [property]: clear },
  ];
}

function highlight(element: HTMLElement, color: string, reduceMotion: boolean): Animation[] {
  const solid = ring(RING_PX, color);
  const rings: Keyframe[] = reduceMotion
    ? [{ boxShadow: solid }, { boxShadow: solid }]
    : fadeInAndOut('boxShadow', solid, ring(RING_PX, applyOpacity(color, 0)));
  const animations = [element.animate(rings, { duration: DURATION_MS, pseudoElement: '::after' })];

  if (!reduceMotion) {
    animations.push(
      element.animate(
        fadeInAndOut('backgroundColor', applyOpacity(color, TINT_SHARE), applyOpacity(color, 0)),
        { duration: DURATION_MS, pseudoElement: '::before' },
      ),
    );
  }
  return animations;
}

/**
 * Scrolls a widget to the centre of the viewport and highlights it: a ring in the given colour along
 * the inside of the widget's edges and a tint of the widget's light background fade in together, hold
 * and fade out together.
 * @remarks
 * Works on any element, so every dashboard host passes the element that frames its widget. The
 * element must be positioned (a containing block for its pseudo-elements) and must not draw a
 * `::before` or `::after` of its own: the highlight is drawn on those layers, over the content, through a rule added to the
 * page once (with the CSP nonce of a `csp-nonce` meta tag). The highlight starts once half the
 * widget — or half the viewport, for a taller widget — is in view, or when the scroll stops, e.g. at
 * the top or bottom edge. Only one widget is highlighted at a time: a new call ends the previous
 * highlight. While it runs the element carries the `data-csdk-reveal-widget` attribute; its style is
 * not written. With reduced motion the scroll jumps and the ring shows at once, without the tint.
 * @param element - The widget's frame.
 * @param options - Highlight colour.
 * @returns A function that stops the scroll wait and the highlight.
 * @sisenseInternal
 */
export function revealWidget(element: HTMLElement, options: RevealWidgetOptions): () => void {
  cancelCurrent?.();
  ensureRevealWidgetRule();

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  element.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });

  let frame: number | undefined;
  let animations: Animation[] = [];
  const cancel = () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    animations.forEach((animation) => animation.cancel());
    element.removeAttribute(REVEAL_WIDGET_ATTRIBUTE);
    if (cancelCurrent === cancel) cancelCurrent = undefined;
  };
  cancelCurrent = cancel;

  const startedAt = performance.now();
  let lastTop: number | undefined;
  let stillFrames = 0;
  const waitUntilVisible = () => {
    const rect = element.getBoundingClientRect();
    stillFrames = lastTop !== undefined && Math.abs(rect.top - lastTop) < 0.5 ? stillFrames + 1 : 0;
    lastTop = rect.top;
    if (
      visibleShare(rect) >= VISIBLE_SHARE ||
      stillFrames >= SETTLED_FRAMES ||
      performance.now() - startedAt > MAX_WAIT_MS
    ) {
      frame = undefined;
      element.setAttribute(REVEAL_WIDGET_ATTRIBUTE, '');
      animations = highlight(element, options.color, reduceMotion);
      animations[0].onfinish = cancel;
      return;
    }
    frame = requestAnimationFrame(waitUntilVisible);
  };
  frame = requestAnimationFrame(waitUntilVisible);

  return cancel;
}
