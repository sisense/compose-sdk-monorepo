import styled from '@emotion/styled';

import { tokens as T } from '../tokens';
import { WarningIcon } from './icons';

/**
 * The pieces of an edit flow's footer — Edit formula and Edit details share them: how far a change
 * reaches, and why a save was refused.
 */

/** Props of {@link ReachNote}. */
interface ReachNoteProps {
  /** The line to read — "Changes apply to all 12 places that use it"; nothing shows while empty. */
  text: string;
}

/**
 * How far a change reaches, at the start of an edit flow's footer. It takes the room before the
 * buttons whether or not it has anything to say, so the buttons stay on the right.
 *
 * @param props - The line to read.
 * @returns The note.
 */
export function ReachNote(props: ReachNoteProps) {
  const { text } = props;
  return (
    <Note>
      {text && (
        <>
          <NoteIcon size={14} color={T.warning} />
          {text}
        </>
      )}
    </Note>
  );
}

/** Props of {@link SaveError}. */
interface SaveErrorProps {
  /** Why the save was refused. */
  message: string;
}

/**
 * Why the last save was refused, in one bar above the footer — the same in Edit formula and Edit
 * details. The flow stays open with what was typed.
 *
 * @param props - The reason.
 * @returns The bar.
 */
export function SaveError(props: SaveErrorProps) {
  const { message } = props;
  return (
    <ErrorBar role="alert">
      <NoteIcon size={14} color={T.negative} />
      {message}
    </ErrorBar>
  );
}

const Note = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  line-height: 18px;
  color: ${T.textStrong};
`;
const NoteIcon = styled(WarningIcon)`
  flex: none;
`;
const ErrorBar = styled.div`
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: ${T.negativeBg};
  border-top: 1px solid ${T.negativeBorder};
  font-family: ${T.fontUi};
  font-size: 13px;
  line-height: 17px;
  color: ${T.negative};
`;
