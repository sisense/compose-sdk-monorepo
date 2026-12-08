import { describe, expect, it } from 'vitest';

import deDe from '@/infra/translation/resources/__external__/de-de';
import esAr from '@/infra/translation/resources/__external__/es-ar';
import esEs from '@/infra/translation/resources/__external__/es-es';
import frFr from '@/infra/translation/resources/__external__/fr-fr';
import itIt from '@/infra/translation/resources/__external__/it-it';
import jaJp from '@/infra/translation/resources/__external__/ja-jp';
import koKr from '@/infra/translation/resources/__external__/ko-kr';
import nlNl from '@/infra/translation/resources/__external__/nl-nl';
import ptBr from '@/infra/translation/resources/__external__/pt-br';
import ruRu from '@/infra/translation/resources/__external__/ru-ru';
import trTr from '@/infra/translation/resources/__external__/tr-tr';
import zhCn from '@/infra/translation/resources/__external__/zh-cn';
import { translation as en } from '@/infra/translation/resources/en';

import { defaultFunctionCatalog, FUNCTION_GROUP_ORDER } from './function-catalog';
import { argumentKey, argumentNames } from './function-catalog-translation';

// The type makes every locale hold each key English holds, and no other; these tests check what
// a type cannot: that English matches the catalogue, and that each text keeps the formula.
const LOCALES = Object.fromEntries(
  [deDe, esAr, esEs, frFr, itIt, jaJp, koKr, nlNl, ptBr, ruRu, trTr, zhCn].map(([entry]) => [
    entry.language,
    entry.resources.formulaEditor.functions,
  ]),
);

const flatten = (node: unknown, prefix = ''): Map<string, unknown> => {
  const out = new Map<string, unknown>();
  if (node === null || typeof node !== 'object') return out.set(prefix, node);
  for (const [key, value] of Object.entries(node)) {
    for (const [path, leaf] of flatten(value, prefix ? `${prefix}.${key}` : key))
      out.set(path, leaf);
  }
  return out;
};

const english = flatten(en.formulaEditor.functions);

/** Each argument name the catalogue's forms write, which the card shows by `args.<key>`. */
const argumentNamesInForms = new Set(
  defaultFunctionCatalog.flatMap((entry) =>
    [...entry.signatures, ...(entry.calculatedDimensionOverride?.signatures ?? [])].flatMap(
      (form) => argumentNames(form.params),
    ),
  ),
);

/** Whether the catalogue reads a text by this key. */
function isRead(key: string): boolean {
  const [head, ...rest] = key.split('.');
  const path = rest.join('.');
  if (head === 'groups') return FUNCTION_GROUP_ORDER.some((group) => group === path);
  if (head === 'args') return [...argumentNamesInForms].some((name) => argumentKey(name) === path);
  const entry = defaultFunctionCatalog.find((candidate) => candidate.name === head);
  if (!entry) return false;
  const cd = entry.calculatedDimensionOverride;
  const form = /^(calculatedDimension\.)?forms\.(\d+)$/.exec(path);
  if (form) return Number(form[2]) < ((form[1] ? cd?.signatures : entry.signatures)?.length ?? 0);
  if (path === 'calculatedDimension.description') return cd !== undefined;
  return ['name', 'description', 'note'].includes(path);
}

/** Words of the formula, which no language translates: keywords and date patterns. */
const FORMULA_WORDS = new Set([
  ...defaultFunctionCatalog.map((entry) => entry.name),
  ...['CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'TRUE', 'FALSE', 'ASC', 'DESC', 'AND', 'OR', 'NOT'],
  ...['NULL', 'IN', 'ALL', 'YYYY', 'MM', 'DD', 'HH'],
]);
const counts = (items: readonly string[]) =>
  items.reduce((map, item) => map.set(item, (map.get(item) ?? 0) + 1), new Map<string, number>());

/**
 * What a translation must keep of its English: the formula's words, fields and quoted literals, a
 * quoted argument name as the language names that argument, the line breaks, the `…` and the
 * closing full stop.
 */
function problems(
  key: string,
  source: string,
  text: string,
  texts: Map<string, unknown>,
): string[] {
  const found: string[] = [];
  if (/[<>′]/.test(text) && !/[<>]/.test(source)) found.push(`${key}: <, > or ′ left from Fusion`);
  if (key.startsWith('args.')) {
    if (/[[\]"(),\n]/.test(text)) found.push(`${key}: brackets, quotes or commas in a name`);
    return found;
  }
  if (key.startsWith('groups.') || key.endsWith('.name')) {
    if (text.includes('\n')) found.push(`${key}: a name on several lines`);
    return found;
  }
  const words = counts(text.match(/\b[A-Z][A-Z0-9_]+\b/g) ?? []);
  for (const [word, n] of counts(source.match(/\b[A-Z][A-Z0-9_]+\b/g) ?? [])) {
    if (FORMULA_WORDS.has(word) && (words.get(word) ?? 0) < n) found.push(`${key}: ${word} lost`);
  }
  const fields = counts(text.match(/\[[^\]]*\]/g) ?? []);
  for (const [field, n] of counts(source.match(/\[[^\]]*\]/g) ?? [])) {
    if ((fields.get(field) ?? 0) < n) found.push(`${key}: ${field} changed`);
  }
  for (const [, quoted] of source.matchAll(/"([^"]+)"/g)) {
    const name = texts.get(`args.${argumentKey(quoted)}`);
    const expected = typeof name === 'string' ? name : quoted;
    if (!text.includes(expected)) found.push(`${key}: "${quoted}" should read "${expected}"`);
  }
  const breaks = (s: string) => s.split('\n').length;
  if (breaks(source) !== breaks(text)) found.push(`${key}: line breaks differ`);
  if (source.split('…').length !== text.split('…').length) found.push(`${key}: "…" differs`);
  if (source.endsWith('.') && !/[.。．]$/.test(text)) found.push(`${key}: no closing full stop`);
  return found;
}

describe('the English function texts', () => {
  it('name and describe every function by its keyword', () => {
    const missing = defaultFunctionCatalog.flatMap(({ name }) =>
      ['name', 'description']
        .map((field) => `${name}.${field}`)
        .filter((key) => typeof english.get(key) !== 'string'),
    );
    expect(missing).toEqual([]);
  });

  it('hold only texts the catalogue reads', () => {
    expect([...english.keys()].filter((key) => !isRead(key))).toEqual([]);
  });

  it('name every argument as its form writes it, by the camelCase of that name', () => {
    const misnamed = [...argumentNamesInForms].filter(
      (name) => english.get(`args.${argumentKey(name)}`) !== name,
    );
    expect(misnamed).toEqual([]);
  });
});

describe.each(Object.entries(LOCALES))('the function texts in %s', (_, dictionary) => {
  const texts = flatten(dictionary);

  it('fill every text', () => {
    const empty = [...texts].filter(([, text]) => typeof text !== 'string' || !text.trim());
    expect(empty).toEqual([]);
  });

  it('give two functions one name only where English does', () => {
    const byName = new Map<string, Set<string>>();
    for (const { name: keyword } of defaultFunctionCatalog) {
      const name = String(texts.get(`${keyword}.name`))
        .trim()
        .toLowerCase();
      const englishName = String(english.get(`${keyword}.name`)).toLowerCase();
      byName.set(name, (byName.get(name) ?? new Set()).add(englishName));
    }
    expect([...byName].filter(([, englishNames]) => englishNames.size > 1)).toEqual([]);
  });

  it('keep the formula and the shape of each text', () => {
    const found = [...english].flatMap(([key, text]) => {
      const translated = texts.get(key);
      return typeof text === 'string' && typeof translated === 'string'
        ? problems(key, text, translated, texts)
        : [];
    });
    expect(found).toEqual([]);
  });
});
