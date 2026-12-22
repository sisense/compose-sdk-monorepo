import { type ReactNode, useState } from 'react';

import styled from '@emotion/styled';
import type { TFunction } from '@sisense/sdk-common';

import { tokenizeFormula } from '../core/formula-highlight';
import { exampleValues, formExample, splitParams } from '../core/function-catalog';
import { argumentLabel, argumentNameLabel } from '../core/function-catalog-translation';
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
    // A right click keeps the formula's focus, as before the text could be selected: a typing card
    // would go with it, and the menu with Copy for the word under the pointer.
    <CardContent
      $wide={Boolean(wide)}
      onMouseDown={(event) => {
        if (event.button !== 0) event.preventDefault();
      }}
    >
      <Header>
        {(!typing || count > 1) && (
          <TopRow>
            <FullName>{entry.displayName}</FullName>
            {count > 1 && (
              // The pager takes no focus from the formula: a click on it while typing must not end
              // the typing, and the card with it. The rest of the card is text to select.
              <Pager onMouseDown={(event) => event.preventDefault()}>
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
          <SignatureLine data-testid="csdk-function-card-signature">
            <Signature
              name={entry.name}
              params={signature.params}
              scope={entry.scopeOnly}
              values={exampleValues(entry, shown)}
              activeArg={activeArg}
              argFilled={argFilled}
              commaTyped={commaTyped}
              closed={closed}
            />
          </SignatureLine>
        )}
        <Text data-testid="csdk-function-card-description">
          {signature?.description ?? entry.description}
        </Text>
        {entry.note && <Note>{entry.note}</Note>}
      </Header>
      {example && (
        <ExampleBand>
          <Overline>{t('formulaEditor.functionCard.example')}</Overline>
          <BandFormula data-testid="csdk-function-card-example">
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
  /** Whether the function means anything only inside a scope: the call is shown in one. */
  scope?: boolean;
  /** The values the form's example passes, by argument: they colour an argument's name. */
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
 * A form as a call, coloured as the editor colours a formula: the function, then each argument (see
 * {@link argument}), the argument being typed lit. A function that means nothing outside a scope is
 * shown in one: `(aggregation, NEXT([date field], number of periods))`.
 *
 * @param props - The function, its parameters and the argument to light.
 * @returns The call as inline runs.
 */
function Signature(props: SignatureProps) {
  const { name, params, scope, values = [], activeArg, argFilled, commaTyped, closed } = props;
  const { t } = useEditorTranslation();
  const trimmed = params.trim();
  // Not a call (` WHEN … END`): read as it is written.
  if (!trimmed.startsWith('(') || !trimmed.endsWith(')')) {
    return (
      <>
        <FormulaText text={`${name} `} />
        {clauses(trimmed, t)}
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
  const call = (
    <>
      <FormulaText text={`${name}(`} />
      {parts.map((part, index) => (
        <span key={index}>
          {index > 0 &&
            (index === nextComma ? (
              <>
                <LitComma data-lit-comma>
                  <FormulaText text="," />
                </LitComma>{' '}
              </>
            ) : (
              <FormulaText text=", " />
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
  if (!scope) return call;
  // The scope `formatSignature` writes: the aggregation it applies to, then the call.
  return (
    <>
      <FormulaText text="(" />
      {argument('aggregation', false, undefined, t)}
      <FormulaText text=", " />
      {call}
      <FormulaText text=")" />
    </>
  );
}

/** The colour of what an argument takes, as the formula colours it; `null` for the text colour. */
type PlaceholderKind = 'fn' | 'number' | 'string' | 'boolean' | null;

/**
 * What an argument takes, read off its name and the value the form's example passes there: an
 * aggregation, ORDERING's ordering or an expression a function's colour, whatever the example passes
 * there; text in quotes the string's; a value the example passes that value's — `decimal places` a
 * number's, `cumulative` TRUE's — anything else none.
 *
 * @param part - The argument in the catalogue's notation.
 * @param value - The value the form's example passes for it, if it passes one.
 * @returns The kind whose colour the argument's name takes.
 */
function placeholderKind(part: string, value: string | undefined): PlaceholderKind {
  if (part.startsWith('"')) return 'string';
  if (/^(?:aggregation|ordering|expression)\b/.test(part)) return 'fn';
  if (value === undefined) return null;
  if (/^["']/.test(value)) return 'string';
  return /^(?:true|false)$/i.test(value) ? 'boolean' : 'number';
}

/**
 * One argument of a form, drawn by what goes there: a field as the chip it becomes in the formula,
 * a call the form needs (`MAX([date field])`) as the formula writes it, a `…` as it is, and anything
 * else by its name in italics, in the colour of what it takes (see {@link placeholderKind}). Lit, a
 * chip is drawn as the token with its card open; anything else gets a soft fill. The names read in
 * the user's language; the colour is read off the English name.
 *
 * @param part - The argument in the catalogue's notation.
 * @param lit - Whether the caret is in this argument.
 * @param value - The value the form's example passes for it, if it passes one.
 * @param t - The editor's `t`, for the argument's name.
 * @returns The argument's runs.
 */
function argument(part: string, lit: boolean, value: string | undefined, t: TFunction): ReactNode {
  const label = argumentLabel(part, t);
  if (/^\[[^\]]*\]$/.test(part)) {
    const chip = <FormulaText text={label} />;
    return lit ? <LitChip data-lit>{chip}</LitChip> : chip;
  }
  let text: ReactNode = part;
  if (part.includes('(')) text = <FormulaText text={label} />;
  else if (part !== '…') {
    text = <Placeholder $kind={placeholderKind(part, value)}>{label}</Placeholder>;
  }
  return lit ? <ActiveArg data-lit>{text}</ActiveArg> : text;
}

/**
 * CASE's notation as it is written, a clause a line — each WHEN after the first, the ELSE and the
 * END start one — its words in the keywords' colour and the rest, `condition` and `result`,
 * placeholders.
 *
 * @param text - CASE's notation after the keyword.
 * @param t - The editor's `t`, for the placeholders' names.
 * @returns The runs.
 */
function clauses(text: string, t: TFunction): ReactNode {
  return text
    .replace(/\s+(?=(?:WHEN|ELSE|END)\b)/g, '\n')
    .split(/(\b(?:WHEN|THEN|ELSE|END)\b|\s+|…)/)
    .map((piece, index) => {
      if (/^(?:WHEN|THEN|ELSE|END)$/.test(piece)) return <FormulaText key={index} text={piece} />;
      if (!piece.trim() || piece === '…') return piece;
      return (
        <Placeholder key={index} $kind={null}>
          {argumentNameLabel(piece, t)}
        </Placeholder>
      );
    });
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
  /* CASE's clauses each on a line (see clauses). */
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
// An argument named for what goes there, in italics, in the colour the formula gives that.
const Placeholder = styled.span<{ $kind: PlaceholderKind }>`
  font-style: italic;
  color: ${({ $kind }) => ($kind ? SYNTAX_STYLE[$kind].color : T.textPrimary)};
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
