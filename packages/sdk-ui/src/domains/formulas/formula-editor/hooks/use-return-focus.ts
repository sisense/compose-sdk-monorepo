import { useEffect, useState } from 'react';

/**
 * Gives the focus back, when the dialog goes, to the control that had it when the dialog opened —
 * the page's + Add new, a row — as a modal dialog does. Only when the focus is lost by then, on the
 * page's body: a host that moved it on purpose keeps its choice. Moving between the dialog's own
 * levels does not count: the dialog stays mounted.
 */
export function useReturnFocus(): void {
  // Read during the first render, before any effect moves the focus into the dialog.
  const [opener] = useState(() =>
    typeof document === 'undefined' ? null : document.activeElement,
  );
  useEffect(
    () => () => {
      // The dialog's nodes are gone by now, and the focus with them, unless someone moved it.
      const lost = document.activeElement === null || document.activeElement === document.body;
      if (lost && opener instanceof HTMLElement && opener.isConnected) opener.focus();
    },
    [opener],
  );
}
