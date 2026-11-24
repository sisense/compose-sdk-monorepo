import { Fragment, type ReactNode } from 'react';

import styled from '@emotion/styled';

import { fieldParts, type FormulaTokenKind, tokenizeFormula } from '../core/formula-highlight';
import {
  FIELD_BRACKET_STYLE,
  FIELD_CHIP_EDGE_LEFT,
  FIELD_CHIP_EDGE_RIGHT,
  FIELD_CHIP_EDGE_STYLE,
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
  // A run with a chip in it — `SUM([Cost])` — stays whole, where the browser would otherwise break
  // between the bracket and the chip. A line breaks between runs: at a space, and after a comma, an
  // operator or a `(` no field follows, so a formula written without spaces still wraps.
  const out: ReactNode[] = [];
  let group: { nodes: ReactNode[]; chip: boolean } = { nodes: [], chip: false };
  const flush = () => {
    if (group.nodes.length) {
      const key = `g${out.length}`;
      out.push(
        group.chip ? (
          <NoBreak key={key} data-formula-run="">
            {group.nodes}
          </NoBreak>
        ) : (
          <Fragment key={key}>{group.nodes}</Fragment>
        ),
      );
    }
    group = { nodes: [], chip: false };
  };
  const runs = tokenizeFormula(text, notation);
  runs.forEach(({ kind, text: run, from }, index) => {
    if (kind === 'field') {
      const { open, name, close } = fieldParts(run);
      group.nodes.push(
        <FieldRun key={from} data-formula-field="">
          {open && <Bracket>{open}</Bracket>}
          {name}
          {close && <Bracket>{close}</Bracket>}
        </FieldRun>,
      );
      group.chip = true;
    } else if (kind) {
      group.nodes.push(
        <SyntaxRun key={from} $kind={kind}>
          {run}
        </SyntaxRun>,
      );
      if (
        run === ',' ||
        kind === 'operator' ||
        (run === '(' && runs[index + 1]?.kind !== 'field')
      ) {
        flush();
        out.push(<wbr key={`b${from}`} />);
      }
    } else {
      run.split(/(\s+)/).forEach((piece, at) => {
        if (!piece) return;
        if (/^\s+$/.test(piece)) {
          flush();
          out.push(piece);
        } else {
          group.nodes.push(<Fragment key={`${from}-${at}`}>{piece}</Fragment>);
        }
      });
    }
  });
  flush();
  return <>{out}</>;
}

// A run of a formula the line does not break inside.
const NoBreak = styled.span`
  white-space: nowrap;
`;

/**
 * For a box that wraps a formula and never scrolls sideways: a run that fits a line stays whole,
 * and only one wider than the box breaks, its field chip too, so a long field name can still be read.
 */
export const WRAP_LONG_RUNS = `
  & [data-formula-run] {
    display: inline-block;
    max-width: 100%;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  & [data-formula-run] [data-formula-field] {
    box-sizing: border-box;
    /* Less the chip's 3px margins. */
    max-width: calc(100% - 6px);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
`;
const FieldRun = styled.span`
  ${FIELD_CHIP_STYLE}
  &::before {
    content: '';
    ${FIELD_CHIP_EDGE_STYLE}
    ${FIELD_CHIP_EDGE_LEFT}
  }
  &::after {
    content: '';
    ${FIELD_CHIP_EDGE_STYLE}
    ${FIELD_CHIP_EDGE_RIGHT}
  }
`;
const Bracket = styled.span`
  ${FIELD_BRACKET_STYLE}
`;
const SyntaxRun = styled.span<{ $kind: Exclude<FormulaTokenKind, 'field'> }>`
  ${({ $kind }) => SYNTAX_STYLE[$kind]}
`;
