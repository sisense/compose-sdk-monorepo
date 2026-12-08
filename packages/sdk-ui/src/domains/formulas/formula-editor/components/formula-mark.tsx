import styled from '@emotion/styled';

import { FxIcon } from './icons';

/** Props for {@link FormulaMark}. */
interface FormulaMarkProps {
  /** 16 by default; 24 in a 24px slot, which draws the icon's 24px variant. */
  size?: 16 | 24;
  /** Set by a styled wrapper, to fit the mark to where it sits: its spacing, box or colour. */
  className?: string;
}

/**
 * The mark of a formula named outside the editor's lists — the Ranked by field, the data browser's
 * formula button, the Rank by band: the lists' fx icon, in the colour of the text around it.
 * Screen readers skip it; what sits beside it names the formula.
 *
 * @param props - Component props.
 * @returns The mark.
 */
export function FormulaMark(props: FormulaMarkProps) {
  return (
    <Mark className={props.className} aria-hidden="true" data-testid="formula-mark">
      <FxIcon size={props.size} />
    </Mark>
  );
}

const Mark = styled.span`
  flex: none;
  display: inline-flex;
  align-items: center;
`;
