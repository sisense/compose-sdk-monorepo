import styled from '@emotion/styled';

import { fieldParts, type FormulaTokenKind, tokenizeFormula } from '../core/formula-highlight';
import {
  FIELD_BRACKET_STYLE,
  FIELD_CHIP_STYLE,
  SYNTAX_STYLE,
} from '../engine/codemirror/jaql-language';

/** Props of {@link FormulaText}. */
interface FormulaTextProps {
  /** The formula to show. */
  text: string;
  /** Reads the catalogue's notation (`<…>` placeholders, `[…]` optional parts) instead of a formula. */
  notation?: boolean;
}

/**
 * A formula outside the editor, coloured exactly as the editor colours it: functions, parentheses
 * and commas blue, numbers and strings green, fields as chips with their brackets. Static text, for
 * hover cards, tooltips and previews.
 *
 * @param props - The formula and how to read it.
 * @returns The formula as inline runs.
 */
export function FormulaText(props: FormulaTextProps) {
  const { text, notation } = props;
  return (
    <>
      {tokenizeFormula(text, notation).map(({ kind, text: run, from }) => {
        if (kind === 'field') {
          const { open, name, close } = fieldParts(run);
          return (
            <FieldRun key={from}>
              {open && <Bracket>{open}</Bracket>}
              {name}
              {close && <Bracket>{close}</Bracket>}
            </FieldRun>
          );
        }
        return kind ? (
          <SyntaxRun key={from} $kind={kind}>
            {run}
          </SyntaxRun>
        ) : (
          run
        );
      })}
    </>
  );
}

const FieldRun = styled.span`
  ${FIELD_CHIP_STYLE}
`;
const Bracket = styled.span`
  ${FIELD_BRACKET_STYLE}
`;
const SyntaxRun = styled.span<{ $kind: Exclude<FormulaTokenKind, 'field'> }>`
  ${({ $kind }) => SYNTAX_STYLE[$kind]}
`;
