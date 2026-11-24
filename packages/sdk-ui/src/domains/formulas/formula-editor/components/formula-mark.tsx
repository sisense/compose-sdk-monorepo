import styled from '@emotion/styled';

import { tokens as T } from '../tokens';

/** What marks a formula in every language: a symbol, not a word. */
const FORMULA_MARK = 'fx';

/** Props for {@link FormulaMark}. */
interface FormulaMarkProps {
  /** Set by a styled wrapper, to fit the mark to where it sits: its size, weight or colour. */
  className?: string;
}

/**
 * Fusion's mark of a formula: `fx`, in italics, in the editor's font and function colour. Screen
 * readers skip it; what sits beside it names the formula.
 *
 * @param props - Component props.
 * @returns The mark.
 */
export function FormulaMark(props: FormulaMarkProps) {
  return (
    <Mark className={props.className} aria-hidden="true">
      {FORMULA_MARK}
    </Mark>
  );
}

const Mark = styled.i`
  flex: none;
  font: italic 600 13px/1 ${T.fontUi};
  color: ${T.syntaxFunction};
`;
