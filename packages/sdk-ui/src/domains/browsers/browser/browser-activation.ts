const INTERACTIVE_DESCENDANT = [
  'a',
  'button',
  'input',
  'select',
  'textarea',
  'summary',
  'label',
  // An editable host takes its own clicks; `contenteditable="false"` content is just content.
  '[contenteditable]:not([contenteditable="false"])',
  '[role="button"]',
  '[role="link"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="tab"]',
  '[role="switch"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="combobox"]',
  '[role="listbox"]',
  '[role="textbox"]',
  '[role="searchbox"]',
  '[role="option"]',
  '[role="slider"]',
  '[role="spinbutton"]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const elementFromTarget = (target: EventTarget | null): Element | null => {
  if (target instanceof Element) return target;
  return target instanceof Node ? target.parentElement : null;
};

type BrowserPointerTarget = {
  readonly target: EventTarget | null;
  readonly currentTarget: EventTarget | null;
};

type BrowserKeyTarget = BrowserPointerTarget & {
  readonly key: string;
};

/**
 * Whether Enter or Space was pressed on the card or row, rather than on a descendant.
 *
 * @param event - Key event from the card or row.
 * @returns `true` when this key should toggle selection.
 */
export const isSelfActivationKey = (event: BrowserKeyTarget): boolean =>
  (event.key === 'Enter' || event.key === ' ') && event.target === event.currentTarget;

/**
 * Whether a click started on a control inside the card or row.
 *
 * The selection checkbox is one of those controls. A click on it is handled by the checkbox and
 * must not also toggle from the card or row.
 *
 * @param event - Click event from the card or row.
 * @returns `true` when the click should not toggle selection.
 */
export const isInteractiveDescendantClick = (event: BrowserPointerTarget): boolean => {
  const { currentTarget } = event;
  const target = elementFromTarget(event.target);
  if (target === null || !(currentTarget instanceof Element) || target === currentTarget) {
    return false;
  }
  const interactive = target.closest(INTERACTIVE_DESCENDANT);
  return (
    interactive !== null && interactive !== currentTarget && currentTarget.contains(interactive)
  );
};
