import { type RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import { unstable_batchedUpdates } from 'react-dom';

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',');

/**
 * Whether a control is on screen: no element between it and the dialog is hidden, as the editor's
 * body is while a step stands in for it.
 *
 * @param element - The control.
 * @param container - The dialog's element.
 * @returns Whether the control can take the focus.
 */
function isShown(element: HTMLElement, container: HTMLElement): boolean {
  for (
    let node: HTMLElement | null = element;
    node && node !== container;
    node = node.parentElement
  ) {
    if (getComputedStyle(node).display === 'none') return false;
  }
  return true;
}

/**
 * Wraps Tab around the dialog: from its last control to its first, and with Shift from its first to
 * its last. Focus lost to the page — after a press on the dialog's background — comes back to the
 * dialog the same way. Focus in something the dialog opened outside itself, such as a menu
 * portalled to the page, is left to that.
 *
 * @param event - The Tab press.
 * @param container - The element holding the dialog and everything it shows over itself.
 */
function keepFocusInside(event: KeyboardEvent, container: HTMLElement | null): void {
  if (!container) return;
  const controls = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => isShown(element, container),
  );
  if (controls.length === 0) return;
  const first = controls[0];
  const last = controls[controls.length - 1];
  const active = document.activeElement;
  const lost = !active || active === document.body;
  if (lost || active === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

/**
 * The layers open over the dialog, oldest first. Only the newest takes Escape: one on its way out —
 * a token card's menu waiting out the card's close delay — must not close with the one just opened.
 */
const escapeLayers: object[] = [];

/**
 * Closes a layer shown over the dialog — a menu, a popover — on Escape, before anything under it
 * sees the key: neither the field with the focus nor the dialog, which would take the same press
 * as "go back" and close more than the layer. Of several layers open at once, only the newest closes.
 *
 * @param onClose - Closes the layer.
 */
export function useCloseOnEscape(onClose: () => void): void {
  // The latest handler, for a listener that subscribes once; see `useDialogKeys`.
  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const layer = {};
    escapeLayers.push(layer);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || escapeLayers[escapeLayers.length - 1] !== layer) return;
      event.preventDefault();
      event.stopPropagation();
      // A document listener is outside React's events; see `useDialogKeys`.
      unstable_batchedUpdates(() => onCloseRef.current());
    };
    // The capture phase on the document comes before every other listener for the key.
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      escapeLayers.splice(escapeLayers.indexOf(layer), 1);
    };
  }, []);
}

/**
 * The keyboard of a modal dialog. Escape goes one level up — whatever `onEscape` makes of that —
 * unless something inside already took the key: an open autocomplete, a field undoing an edit. Tab
 * keeps to the dialog's own controls instead of leaving for the page behind it.
 *
 * It listens on the document, so the keys work wherever the focus is, even nowhere. A layer that
 * closes on Escape over the dialog — a menu, a popover — listens in the capture phase and stops the
 * key, so one press closes one layer.
 *
 * @param containerRef - The element holding the dialog and everything it shows over itself.
 * @param onEscape - Goes one level up: closes the topmost part of the dialog, or the dialog itself.
 */
export function useDialogKeys(
  containerRef: RefObject<HTMLElement | null>,
  onEscape: () => void,
): void {
  // The latest handler, for a listener that subscribes once. Written after each commit, never
  // during render, so it is current before any key can reach the listener.
  const onEscapeRef = useRef(onEscape);
  useLayoutEffect(() => {
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        // One render for everything the step back changes. A document listener is outside React's
        // events, which a legacy root — Fusion mounts the editor on one — batches only inside.
        unstable_batchedUpdates(() => onEscapeRef.current());
      } else if (event.key === 'Tab') {
        keepFocusInside(event, containerRef.current);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [containerRef]);
}
