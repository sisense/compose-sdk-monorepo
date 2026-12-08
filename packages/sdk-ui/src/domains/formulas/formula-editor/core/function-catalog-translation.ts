import type { TFunction } from '@sisense/sdk-common';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import type {
  FunctionDefinition,
  FunctionEntry,
  FunctionFormDefinition,
  FunctionGroup,
  FunctionSignature,
} from '../types';
import { defaultFunctionCatalog, splitParams } from './function-catalog';

const KEY = 'formulaEditor.functions';

// A text the catalogue has for some functions only (a note, a form's own description) reads empty
// where a function has none.
const optional = (t: TFunction, key: string): string | undefined =>
  t(key, { defaultValue: '' }) || undefined;

const readForms = (
  t: TFunction,
  forms: FunctionFormDefinition[],
  key: string,
): FunctionSignature[] =>
  forms.map((form, index) => {
    const description = optional(t, `${key}.forms.${index}`);
    return description === undefined ? form : { ...form, description };
  });

/**
 * The function catalogue as a person reads it: each function's name, description, note and the
 * descriptions of its forms, from the translation files under `formulaEditor.functions`, keyed by
 * the keyword. The keywords, the forms and the examples are the formula and come from the
 * catalogue as they are.
 *
 * @param catalog - The catalogue's functions.
 * @param t - A `t` in the language to read: the editor's for what the user reads, an English one
 *   for the checks and the AI prompt.
 * @returns The functions with their texts.
 */
export function resolveCatalog(catalog: FunctionDefinition[], t: TFunction): FunctionEntry[] {
  return catalog.map(({ calculatedDimensionOverride: cd, ...entry }) => {
    const key = `${KEY}.${entry.name}`;
    const note = optional(t, `${key}.note`);
    const cdDescription = optional(t, `${key}.calculatedDimension.description`);
    return {
      ...entry,
      displayName: t(`${key}.name`),
      description: t(`${key}.description`),
      signatures: readForms(t, entry.signatures, key),
      ...(note !== undefined && { note }),
      ...(cd && {
        calculatedDimensionOverride: {
          ...cd,
          ...(cdDescription !== undefined && { description: cdDescription }),
          ...(cd.signatures && {
            signatures: readForms(t, cd.signatures, `${key}.calculatedDimension`),
          }),
        },
      }),
    };
  });
}

/**
 * @returns The default catalogue in English, which the checks and the AI prompt read whatever the
 *   user's language.
 */
export const englishCatalog = (): FunctionEntry[] =>
  resolveCatalog(defaultFunctionCatalog, i18nextInstance.getFixedT('en'));

/**
 * @param group - The group's id.
 * @param t - The editor's `t`.
 * @returns The group's name in the user's language.
 */
export const functionGroupLabel = (group: FunctionGroup, t: TFunction): string =>
  t(`${KEY}.groups.${group}`);

/** The letter or digit that tells apart two arguments of one name: `numeric field A`, `aggregation 2`. */
const NAME_SUFFIX = /\s(?:[AB12xy])$/;

const splitName = (name: string): [base: string, suffix: string] => {
  const suffix = NAME_SUFFIX.exec(name)?.[0] ?? '';
  return [name.slice(0, name.length - suffix.length), suffix];
};

// Whether a form writes a name that reads in the user's language; `k`, `N`, `ASC/DESC` and `…` do not.
const isTranslated = (name: string): boolean => /^[a-zR][a-z ]+$/.test(name);

/**
 * @param name - An argument's name as a form writes it, without its distinguishing letter.
 * @returns The key of its text under `formulaEditor.functions.args`: `decimal places` → `decimalPlaces`.
 */
export const argumentKey = (name: string): string =>
  name
    .replace(/\s+(.)/g, (_, next: string) => next.toUpperCase())
    .replace(/^./, (first) => first.toLowerCase());

/**
 * @param name - An argument's name as a form writes it, without brackets or quotes.
 * @param t - The editor's `t`.
 * @returns The name in the user's language, its distinguishing letter or digit kept; a name the
 *   dictionaries do not hold, such as one from a host's own catalogue, as written.
 */
export function argumentNameLabel(name: string, t: TFunction): string {
  const [base, suffix] = splitName(name);
  return isTranslated(base)
    ? t(`${KEY}.args.${argumentKey(base)}`, { defaultValue: base }) + suffix
    : name;
}

/**
 * One argument of a form as the card shows it in the user's language: a field keeps its brackets,
 * a text its quotes, a call its keyword and notation (only the field names inside are translated).
 * A name that reads the same in every language, such as `k` or `"ASC/DESC"`, stays as written.
 *
 * @param part - One argument as `FunctionSignature.params` writes it.
 * @param t - The editor's `t`.
 * @returns What the card shows for it.
 */
export function argumentLabel(part: string, t: TFunction): string {
  if (part.includes('(')) {
    return part.replace(/\[([^\]]+)\]/g, (_, name: string) => `[${argumentNameLabel(name, t)}]`);
  }
  const wrapped = /^([["])(.*)([\]"])$/.exec(part);
  if (!wrapped) return argumentNameLabel(part, t);
  const [, open, name, close] = wrapped;
  return `${open}${argumentNameLabel(name, t)}${close}`;
}

/**
 * The argument names the parameters of a form read by, as a person sees them in a language: what
 * `formulaEditor.functions.args` must hold.
 *
 * @param params - One form's parameters, as `FunctionSignature.params` writes them.
 * @returns The names, without brackets, quotes or distinguishing letters.
 */
export function argumentNames(params: string): string[] {
  const trimmed = params.trim();
  // CASE's notation: its words in capitals are the syntax, the rest are argument names.
  if (!trimmed.startsWith('(')) {
    return trimmed.split(/\s+/).filter((word) => /^[a-z]/.test(word));
  }
  return splitParams(trimmed).flatMap((part) => {
    const names = part.includes('(')
      ? [...part.matchAll(/\[([^\]]+)\]/g)].map((match) => match[1])
      : [part.replace(/^[["](.*)[\]"]$/, '$1')];
    return names.map((name) => splitName(name)[0]).filter(isTranslated);
  });
}
