import { type ReactNode, useState } from 'react';

import styled from '@emotion/styled';
import type { TFunction } from '@sisense/sdk-common';

import { tokenizeFormula } from '../core/formula-highlight';
import { exampleValues, formExample, splitParams } from '../core/function-catalog';
import { SYNTAX_STYLE } from '../engine/codemirror/jaql-language';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { tokens as T } from '../tokens';
import type { FunctionEntry } from '../types';
import { FormulaText } from './formula-text';
import { HOVER_CARD_WIDTH, TYPING_CARD_WIDTH } from './hover-card';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';

/** Props of {@link FunctionCard}. */
export interface FunctionCardProps {
  /** The function to describe. */
  entry: FunctionEntry;
  /** The card under a call being typed: as wide as the suggestions, wider than a hover card. */
  wide?: boolean;
  /**
   * The form shown first, an index into `entry.signatures`; the pager moves off it.
   * Key the card on it, so a new one starts the card over. Defaults to the first.
   */
  form?: number;
  /** The argument the caret is in, while a call is typed: lit in the signature. */
  activeArg?: number;
  /**
   * Whether that argument has something in it already: the comma after it, what comes next, is lit
   * instead.
   */
  argFilled?: boolean;
  /** Whether the comma after that argument is written already: it is not lit then. */
  commaTyped?: boolean;
  /** Whether the call's `)` is written already: it is not lit then. */
  closed?: boolean;
}

/**
 * One function's card, the same wherever you meet the function: its row in the Functions tab, its
 * name in the formula, and the call you are typing. It shows one form in full — the call, each field
 * it takes a chip named for the kind of field, what it does under it, and its example on the grey
 * band. A function with several forms has a pager at the top, by its full name. While you type, the
 * argument the caret is in is lit.
 *
 * Only the content: the hover card in the list, and CodeMirror's tooltip box in the formula, frame
 * it.
 *
 * @param props - The function, the form to start on and the argument being typed.
 * @returns The card's content.
 */
export function FunctionCard(props: FunctionCardProps) {
  const { entry, form = 0, activeArg, argFilled, commaTyped, closed, wide } = props;
  const { t } = useEditorTranslation();
  const count = entry.signatures.length;
  const [shown, setShown] = useState(() => Math.min(Math.max(form, 0), Math.max(count - 1, 0)));
  const signature = entry.signatures[shown];
  const example = formExample(entry, shown);
  const page = (step: number) => setShown((current) => (current + step + count) % count);
  // While a call is typed, the name is on the line already: the card leads with the call — unless
  // the pager's row is there anyway, for a function with several forms, where the name heads it.
  const typing = activeArg !== undefined;

  return (
    // The card takes no focus from the formula: a click on the pager while typing must not end the
    // typing, and the card with it.
    <CardContent $wide={Boolean(wide)} onMouseDown={(event) => event.preventDefault()}>
      <Header>
        {(!typing || count > 1) && (
          <TopRow>
            <FullName>{entry.displayName}</FullName>
            {count > 1 && (
              <Pager>
                <PageButton
                  type="button"
                  aria-label={t('formulaEditor.functionCard.previousForm')}
                  onClick={() => page(-1)}
                >
                  <ChevronLeftIcon size={12} color={T.textSecondary} />
                </PageButton>
                <PageCount>
                  {t('formulaEditor.functionCard.formOf', { current: shown + 1, total: count })}
                </PageCount>
                <PageButton
                  type="button"
                  aria-label={t('formulaEditor.functionCard.nextForm')}
                  onClick={() => page(1)}
                >
                  <ChevronRightIcon size={12} color={T.textSecondary} />
                </PageButton>
              </Pager>
            )}
          </TopRow>
        )}
        {signature && (
          <SignatureLine data-testid="function-card-signature">
            <Signature
              name={entry.name}
              params={signature.params}
              values={exampleValues(entry, shown)}
              activeArg={activeArg}
              argFilled={argFilled}
              commaTyped={commaTyped}
              closed={closed}
            />
          </SignatureLine>
        )}
        <Text>{signature?.description ?? entry.description}</Text>
        {entry.note && <Note>{entry.note}</Note>}
      </Header>
      {example && (
        <ExampleBand>
          <Overline>{t('formulaEditor.functionCard.example')}</Overline>
          <BandFormula>
            <FormulaText text={clauseLines(example)} />
          </BandFormula>
        </ExampleBand>
      )}
    </CardContent>
  );
}

/** Props of {@link Signature}. */
interface SignatureProps {
  /** The function's keyword. */
  name: string;
  /** One form's parameters, in the catalogue's notation. */
  params: string;
  /** The values the form's example passes, by argument: shown in place of a value's name. */
  values?: readonly (string | undefined)[];
  /** The argument to light; past the last part, a `…` part stands for it. */
  activeArg?: number;
  /** Whether the argument has something in it: the comma after it is lit, when one follows. */
  argFilled?: boolean;
  /** Whether that comma is written already. */
  commaTyped?: boolean;
  /** Whether the closing bracket is written already. */
  closed?: boolean;
}

/**
 * A form as a call, coloured as the editor colours a formula: the function, then each argument — a
 * field the chip it would be in the formula, named for the kind of field it takes, anything else in
 * the catalogue's notation — the argument being typed lit.
 *
 * @param props - The function, its parameters and the argument to light.
 * @returns The call as inline runs.
 */
function Signature(props: SignatureProps) {
  const { name, params, values = [], activeArg, argFilled, commaTyped, closed } = props;
  const { t } = useEditorTranslation();
  const trimmed = params.trim();
  // Not a call (` WHEN … END`): read as it is written, its placeholders as chips.
  if (!trimmed.startsWith('(') || !trimmed.endsWith(')')) {
    return (
      <>
        <FormulaText text={`${name} `} />
        {withChips(trimmed)}
      </>
    );
  }
  const parts = splitParams(trimmed);
  const last = parts.length - 1;
  const variadic = activeArg !== undefined && activeArg > last && parts[last]?.includes('…');
  const typedIn = variadic ? last : activeArg ?? -1;
  // A filled argument: what to type next is lit instead — the comma before the next argument, or
  // after the last one the closing bracket — unless it is written already, and then nothing is.
  const filled = Boolean(argFilled) && !variadic && typedIn >= 0;
  const nextComma = filled && typedIn < last && !commaTyped ? typedIn + 1 : -1;
  const closeNext = filled && typedIn === last && !closed;
  const lit = filled ? -1 : typedIn;
  return (
    <>
      <FormulaText text={`${name}(`} />
      {parts.map((part, index) => (
        <span key={index}>
          {index > 0 &&
            (index === nextComma ? (
              <>
                <LitComma data-lit-comma>
                  <FormulaText text="," notation />
                </LitComma>{' '}
              </>
            ) : (
              <FormulaText text=", " notation />
            ))}
          {argument(part, index === lit, values[index], t)}
        </span>
      ))}
      {closeNext ? (
        <LitComma data-lit-comma>
          <FormulaText text=")" />
        </LitComma>
      ) : (
        <FormulaText text=")" />
      )}
    </>
  );
}

/**
 * How a card names the value an argument takes: `2` as `number`, TRUE as `true or false`, and text
 * as the argument's own name in quotes — `"R expression"` — since text is always written quoted.
 *
 * @param value - The literal, as the example writes it.
 * @param argumentLabel - The argument's name, as the card writes it.
 * @param t - Translates the names of the value kinds.
 * @returns The value's name and the formula's colour for it.
 */
function literalKind(
  value: string,
  argumentLabel: string,
  t: TFunction,
): { name: string; kind: 'number' | 'string' | 'boolean' } {
  if (/^["']/.test(value)) return { name: `"${argumentLabel}"`, kind: 'string' };
  if (/^(?:true|false)$/i.test(value)) {
    return { name: t('formulaEditor.functionCard.valueKind.boolean'), kind: 'boolean' };
  }
  return { name: t('formulaEditor.functionCard.valueKind.number'), kind: 'number' };
}

/**
 * One required argument of a form (`<…>`), drawn by what goes there: one the example passes a
 * value for — `<num digits>` as `2` — as the name of that kind of value in the formula's colour for
 * it (`number`, green); anything else — a field, a value, an aggregation — as the chip it becomes in
 * the formula, under its name. An optional part (`[…]`) stays as written. Lit, a chip is drawn as the
 * token with its card open; anything else gets a soft fill.
 *
 * @param part - The argument in the catalogue's notation.
 * @param lit - Whether the caret is in this argument.
 * @param value - The value the form's example passes for it, if it passes one.
 * @param t - Translates the names of the value kinds.
 * @returns The argument's runs.
 */
function argument(part: string, lit: boolean, value: string | undefined, t: TFunction): ReactNode {
  const trimmed = part.trim();
  // An optional argument that brings its own comma — `[<Ordering>,] <R expression>` — runs into
  // the next one: the optional one first, then the argument after it drawn on its own.
  const lead = /^(\[[^\]]*,\s*\])\s*(<[^<>]+>)$/.exec(trimmed);
  if (lead) {
    return (
      <>
        <Optional>{withoutAngles(lead[1])}</Optional> {argument(lead[2], lit, value, t)}
      </>
    );
  }
  const required = /^<([^<>]+)>$/.exec(trimmed);
  if (required && value === undefined) {
    const chip = <FormulaText text={`[${argumentName(required[1])}]`} />;
    return lit ? <LitChip data-lit>{chip}</LitChip> : chip;
  }
  const literal =
    required && value !== undefined ? literalKind(value, argumentName(required[1]), t) : undefined;
  let text: ReactNode;
  if (literal) text = <Literal $kind={literal.kind}>{literal.name}</Literal>;
  // An optional argument, `[<N>]` or `[ASC/DESC]`: in square brackets, a step quieter.
  else if (/^\[[\s\S]*\]$/.test(trimmed)) text = <Optional>{withoutAngles(trimmed)}</Optional>;
  else text = withChips(trimmed);
  return lit ? <ActiveArg data-lit>{text}</ActiveArg> : text;
}

/**
 * An argument's name as the card writes it, the same for every function: in lower case, words
 * apart — `Time Field` and `standard_dev` read `time field` and `standard dev`. A capital that is a
 * name in itself (`R`, `N`, `A`, `ASC`) stays.
 *
 * @param raw - The name as the catalogue writes it, without its `< >`.
 * @returns The name the card shows.
 */
function argumentName(raw: string): string {
  return raw
    .replace(/_/g, ' ')
    .trim()
    .split(/\s+/)
    .map((word) => (/^[A-Z][a-z]+$/.test(word) ? word.toLowerCase() : word))
    .join(' ');
}

/**
 * Text with each `<placeholder>` written as its name: `[<Expression 2>, …]` reads
 * `[expression 2, …]`.
 *
 * @param text - Notation.
 * @returns The text without angle brackets.
 */
function withoutAngles(text: string): string {
  return text.replace(/<([^<>]+)>/g, (_, raw: string) => argumentName(raw));
}

/**
 * A CASE example a clause a line: each WHEN after the first, and ELSE, start one. The catalogue
 * keeps it on one line, the way the server parses it.
 *
 * @param example - The example formula.
 * @returns The example, with line breaks for CASE.
 */
function clauseLines(example: string): string {
  if (!/\bCASE\b/i.test(example)) return example;
  const breakClauses = (code: string) => code.replace(/(?<!CASE)\s+(?=(?:WHEN|ELSE)\b)/g, '\n');
  // Only outside text values and field names, read as the editor reads them: a WHEN or ELSE inside
  // quotes or brackets is part of them.
  let out = '';
  let code = '';
  tokenizeFormula(example).forEach(({ kind, text }) => {
    if (kind === 'string' || kind === 'field') {
      out += breakClauses(code) + text;
      code = '';
    } else {
      code += text;
    }
  });
  return out + breakClauses(code);
}

/**
 * CASE as it is written, a clause a line: its repeated WHEN, its ELSE and its END each start one.
 * Other notation is left as it is.
 *
 * @param text - Notation.
 * @returns The notation, with line breaks for CASE.
 */
function onLines(text: string): string {
  if (!/\bWHEN\b/.test(text)) return text;
  return text
    .replace(/\s*\[ … \]/, '\n[ WHEN … THEN … ]')
    .replace(/\s*\[ ELSE/, '\n[ ELSE')
    .replace(/\s*\bEND\b/, '\nEND');
}

/**
 * Notation with each `<placeholder>` as a chip under its name and the words between as written —
 * CASE's `WHEN <condition> THEN <result_expression> … END`.
 *
 * @param text - Notation.
 * @returns The runs.
 */
function withChips(text: string): ReactNode {
  return onLines(text)
    .split(/(<[^<>]+>)/)
    .map((piece, index) => {
      const placeholder = /^<([^<>]+)>$/.exec(piece);
      if (placeholder) {
        return <FormulaText key={index} text={`[${argumentName(placeholder[1])}]`} />;
      }
      return piece ? <FormulaText key={index} text={piece} notation /> : null;
    });
}

const CardContent = styled.div<{ $wide: boolean }>`
  box-sizing: border-box;
  /* Inside a 1px frame: the hover card's in the list, CodeMirror's tooltip box in the formula. */
  width: ${({ $wide }) => ($wide ? TYPING_CARD_WIDTH : HOVER_CARD_WIDTH) - 2}px;
  font-family: ${T.fontUi};
  color: ${T.textPrimary};
  text-align: left;
`;
// The call and what it does, under the function's full name.
const Header = styled.div`
  padding: 14px 16px 16px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
`;
// The function's full name, and for a function with several forms the pager, on one line at the top.
const TopRow = styled.div`
  align-self: stretch;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 20px;
`;
const Pager = styled.span`
  flex: none;
  display: flex;
  align-items: center;
  gap: 2px;
  margin-right: -4px;
`;
const PageButton = styled.button`
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  &:hover {
    background: ${T.hover};
  }
`;
const PageCount = styled.span`
  font-size: 11px;
  white-space: nowrap;
`;
// What the function is called in words — `Average`, `Covariance (sample)` — over its call.
const FullName = styled.div`
  min-width: 0;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  font-weight: 600;
  line-height: 18px;
  color: ${T.textPrimary};
`;
// Chips 20px tall on 24px lines, so a call that wraps keeps its chips apart.
const SignatureLine = styled.div`
  /* CASE's clauses each on a line (see onLines). */
  white-space: pre-line;
  font-family: ${T.fontCode};
  font-size: 13px;
  line-height: 24px;
  word-break: break-word;
`;
// The comma, or the closing bracket, to type next: bold, on the lit argument's soft grey.
const LitComma = styled.span`
  border-radius: ${T.radiusS};
  padding: 2px 3px;
  background: ${T.bgSunken};
  font-weight: 700;
`;
// An optional argument, in its square brackets, in the secondary text colour.
const Optional = styled.span`
  color: ${T.textSecondary};
`;
// What kind of value goes in an argument, in the colour the formula gives that kind.
const Literal = styled.span<{ $kind: 'number' | 'string' | 'boolean' }>`
  color: ${({ $kind }) => SYNTAX_STYLE[$kind].color};
`;
// The chip the caret is in: its name semibold, the chip as it is.
const LitChip = styled.span`
  font-weight: 600;
`;
// Any other argument the caret is in: semibold on the lists' soft grey, in the text's own colours.
const ActiveArg = styled.span`
  border-radius: ${T.radiusS};
  padding: 2px 4px;
  background: ${T.bgSunken};
  font-weight: 600;
`;
// The example band's label, in sentence case.
const Overline = styled.div`
  font-family: ${T.fontDisplay};
  font-size: 11px;
  line-height: 15px;
  color: ${T.textSecondary};
`;
// A description's own line breaks are kept: QUARTILE's says what each k returns, a line each.
const Text = styled.div`
  font-size: 13px;
  line-height: 18px;
  color: ${T.textPrimary};
  white-space: pre-line;
`;
const Note = styled.div`
  font-size: 11px;
  line-height: 16px;
  color: ${T.textSecondary};
`;
const ExampleBand = styled.div`
  /* The header's 16px sides, so the example lines up with the call above it. */
  padding: 10px 16px 12px;
  border-top: 1px solid ${T.borderSubtle};
  background: ${T.bgSubtle};
  display: flex;
  flex-direction: column;
  gap: 4px;
`;
const BandFormula = styled.div`
  font-family: ${T.fontCode};
  font-size: 11px;
  line-height: 19px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`;
