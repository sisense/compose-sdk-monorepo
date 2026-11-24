import type { TFunction } from '@sisense/sdk-common';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

/**
 * A save refused because another shared formula of the data source already has the name. The save
 * step says it under Name instead of in the bar above its footer.
 */
export class NameTakenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NameTakenError';
  }
}

/**
 * Whether a host's rejection is the shared-formulas API's answer for a taken name: HTTP 409. The
 * Sisense HTTP client's error gives its status as text (`'409'`); a host's own may give a number.
 *
 * @param reason - What the host's save rejected with.
 * @returns True when it carries the status 409.
 */
export function isNameConflict(reason: unknown): boolean {
  return (
    typeof reason === 'object' &&
    reason !== null &&
    'status' in reason &&
    String(reason.status) === '409'
  );
}

/**
 * What is said under Name when another formula of the data source has the name.
 *
 * @param name - The name typed.
 * @param dataSource - The data source's title.
 * @param t - Translates the message.
 * @returns The message.
 */
export const nameTakenMessage = (
  name: string,
  dataSource: string,
  t: TFunction = i18nextInstance.t,
): string =>
  t('formulaEditor.sharedFormulas.save.nameTaken', {
    name,
    dataSource,
    interpolation: { escapeValue: false },
  });

/**
 * A free name for a copy of a shared formula, as the Formulas page names one: `Copy of <name>`, then
 * `Copy of <name> (1)`, `(2)`…, in the user's language. Never one the data source's formulas have
 * (in any case), and within the longest name the API stores: the name gives way, never the words
 * around it.
 *
 * @param name - The formula's name.
 * @param taken - The names the data source's shared formulas have.
 * @param max - The longest name the API stores.
 * @param t - Translates the copy's name around the formula's.
 * @returns The copy's name; a taken one only when a translation names every copy alike, which the
 *   save then refuses as a taken name rather than this looking on for ever.
 */
export function copyName(
  name: string,
  taken: Iterable<string>,
  max: number,
  t: TFunction = i18nextInstance.t,
): string {
  const used = new Set([...taken].map((n) => n.toLowerCase()));
  let copy = name;
  // The numbered names differ from each other, so one of the first `used.size + 1` is free; the
  // unnumbered one may be the same as one of them once the name is shortened.
  for (let n = 0; n <= used.size + 1; n += 1) {
    const named = (base: string) =>
      t(
        n === 0
          ? 'formulaEditor.sharedFormulas.duplicate.copyName'
          : 'formulaEditor.sharedFormulas.duplicate.copyNameNumbered',
        { name: base, number: n, interpolation: { escapeValue: false } },
      );
    // The room the name has: the longest name, less what the copy's name adds around it.
    // A cut inside a surrogate pair would leave half of it: drop that half. A joined emoji
    // (a flag, a ZWJ sequence) may still split, as valid text.
    const base = name.slice(0, Math.max(0, max - named('').length)).replace(/[\uD800-\uDBFF]$/, '');
    copy = named(base.trimEnd());
    if (!used.has(copy.toLowerCase())) return copy;
  }
  return copy;
}
