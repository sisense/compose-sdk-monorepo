/* eslint-disable i18next/no-literal-string -- design impl: user-facing strings pending i18n wiring */
import styled from '@emotion/styled';

import { CodeEditor, type CodeEditorHandle } from '../engine/code-editor';
import { tokens as T } from '../tokens';
import type { FormulaColumn, FunctionEntry } from '../types';
import { sweep } from './common-styles';
import { CloseIcon, FormatIcon, RedoIcon, SparkleIcon, UndoIcon, WarningIcon } from './icons';

/**
 * State of the read-only "explain" row shown above the validation footer.
 */
export interface ExplainRowState {
  active: boolean;
  busy: boolean;
  result: string | null;
  error: string | null;
  onToggle: () => void;
  onClose: () => void;
}

/**
 * The formula card: toolbar, code editor, optional explain row, and the validation footer.
 */
export interface FormulaCardProps {
  editorRef: React.Ref<CodeEditorHandle>;
  value: string;
  onChange: (v: string) => void;
  onCursorChange: (p: { line: number; column: number }) => void;
  onHistoryChange: (s: { canUndo: boolean; canRedo: boolean }) => void;
  editable?: boolean;
  catalog: FunctionEntry[];
  columns: FormulaColumn[];
  columnsWithFilters?: string[];
  onChipClick: (name: string, el: HTMLElement, from: number) => void;
  onChipHover?: (name: string, el: HTMLElement, from: number) => void;
  onChipHoverEnd?: () => void;
  placeholder?: string;

  decide?: boolean;
  isGenerating?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onFormat?: () => void;
  onAccept?: () => void;
  onReject?: () => void;

  statusKind: 'valid' | 'empty' | 'error';
  cursorText: string;
  errorCount?: number;
  errorMessage?: string | null;
  isValidating?: boolean;

  /** Whether the Explain control is offered. */
  explainEnabled?: boolean;
  explain: ExplainRowState;
}

/**
 * The formula card: the toolbar (or, while an AI suggestion awaits a decision, its Accept / Reject
 * header), the code editor, the optional explain row, the first error, and the validation footer
 * with the Explain toggle.
 *
 * @param props - Component props.
 * @returns The card.
 */
export function FormulaCard(props: FormulaCardProps) {
  const {
    editorRef,
    decide,
    isGenerating,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
    onFormat,
    onAccept,
    onReject,
    statusKind,
    cursorText,
    errorCount,
    errorMessage,
    explainEnabled,
    explain,
  } = props;

  return (
    <Card $decide={decide}>
      {isGenerating && (
        <ProgressTrack>
          <ProgressBar />
        </ProgressTrack>
      )}

      {decide ? (
        <DecideHeader>
          <SparkleIcon color={T.brand800} />
          <AiLabel>AI suggestion</AiLabel>
          <NotInsertedPill title="Not inserted yet · read-only">
            Not inserted yet · read-only
          </NotInsertedPill>
          <Spacer />
          <AcceptButton type="button" onClick={onAccept}>
            Accept
          </AcceptButton>
          <RejectButton
            type="button"
            title="Reject — restore the formula from before the prompt"
            onClick={onReject}
          >
            Reject
          </RejectButton>
        </DecideHeader>
      ) : (
        <Toolbar>
          <Overline>Formula</Overline>
          <Spacer as="div" />
          <IconBtn title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={onUndo}>
            <UndoIcon color={T.iconPrimary} />
          </IconBtn>
          <IconBtn title="Redo (Ctrl+Y)" disabled={!canRedo} onClick={onRedo}>
            <RedoIcon color={T.iconPrimary} />
          </IconBtn>
          <ToolbarDivider />
          <IconBtn title="Format formula (Shift+Alt+F)" onClick={onFormat}>
            <FormatIcon color={T.iconPrimary} />
          </IconBtn>
        </Toolbar>
      )}

      <EditorHost>
        <CodeEditor
          ref={editorRef}
          value={props.value}
          onChange={props.onChange}
          onCursorChange={props.onCursorChange}
          onHistoryChange={props.onHistoryChange}
          editable={props.editable ?? !decide}
          catalog={props.catalog}
          columns={props.columns}
          columnsWithFilters={props.columnsWithFilters}
          onChipClick={props.onChipClick}
          onChipHover={props.onChipHover}
          onChipHoverEnd={props.onChipHoverEnd}
          placeholder={props.placeholder}
          autoFocus
        />
      </EditorHost>

      {explain.active && (
        <ExplainRow>
          <ExplainIcon color={T.brand800} />
          <ExplainText>
            <ExplainTitle>How this formula works</ExplainTitle>
            <ExplainBody>
              {explain.busy && 'Explaining…'}
              {!explain.busy && explain.error && <ExplainError>{explain.error}</ExplainError>}
              {!explain.busy && !explain.error && explain.result}
            </ExplainBody>
          </ExplainText>
          <ExplainClose type="button" title="Close explanation" onClick={explain.onClose}>
            <CloseIcon size={14} color={T.brand800} />
          </ExplainClose>
        </ExplainRow>
      )}

      {statusKind === 'error' && errorMessage && (
        <ErrorRow>
          <ErrorIcon color={T.negative} />
          <ErrorText>{errorMessage}</ErrorText>
        </ErrorRow>
      )}

      <Footer>
        {statusKind === 'valid' && (
          <>
            <StatusPill $color={T.positiveText}>
              <StatusDot $color={T.positive} />
              Valid
            </StatusPill>
            <CursorText>{cursorText}</CursorText>
          </>
        )}
        {statusKind === 'empty' && (
          <>
            <StatusPill $color={T.textTertiary}>
              <StatusDot $color={T.borderStrong} />
              Empty formula
            </StatusPill>
            <CursorText>{cursorText}</CursorText>
          </>
        )}
        {statusKind === 'error' && (
          <>
            <StatusPill $color={T.negative}>
              <StatusDot $color={T.negative} />
              {errorCount === 1 ? '1 error' : `${errorCount} errors`}
            </StatusPill>
            <CursorText>{cursorText}</CursorText>
          </>
        )}
        <Spacer />

        {explainEnabled && (
          <ToggleBtn
            on={explain.active}
            disabled={decide || statusKind === 'empty'}
            title={
              statusKind === 'empty'
                ? 'Write a formula to explain it'
                : 'Explain the current formula'
            }
            onClick={explain.onToggle}
          >
            <SparkleIcon size={13} color={explain.active ? T.brand800 : T.iconPrimary} />
            Explain
          </ToggleBtn>
        )}
      </Footer>
    </Card>
  );
}

function IconBtn({
  title,
  disabled,
  onClick,
  children,
}: {
  title: string;
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <IconButton type="button" title={title} disabled={disabled} onClick={onClick}>
      {children}
    </IconButton>
  );
}

function ToggleBtn({
  on,
  disabled,
  title,
  onClick,
  children,
}: {
  on: boolean;
  disabled?: boolean;
  title: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <ToggleButton type="button" title={title} disabled={disabled} onClick={onClick} $on={on}>
      {children}
    </ToggleButton>
  );
}

const Card = styled.div<{ $decide?: boolean }>`
  flex: 1.5;
  display: flex;
  flex-direction: column;
  /* Also where the results preview's splitter stops. */
  min-height: 190px;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusM};
  overflow: hidden;
  position: relative;
  /* A ring while an AI suggestion awaits a decision. */
  ${({ $decide }) => $decide && `box-shadow: inset 0 0 0 2px ${T.brand};`}
`;
const ProgressTrack = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: ${T.brand100};
  overflow: hidden;
  z-index: 6;
`;
const ProgressBar = styled.div`
  width: 30%;
  height: 100%;
  background: ${T.brand};
  animation: ${sweep} 1.4s cubic-bezier(0.2, 0, 0, 1) infinite;
`;
/* One line at every size: in the small dialog the pill gives way first, the buttons never do. */
const DecideHeader = styled.div`
  flex: none;
  min-height: 42px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px 6px 14px;
  background: ${T.brand25};
  border-bottom: 1px solid ${T.brand};
`;
const AiLabel = styled.span`
  flex: none;
  font-family: ${T.fontUi};
  font-size: 11px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  white-space: nowrap;
  color: ${T.brand800};
`;
const NotInsertedPill = styled.span`
  min-width: 0;
  box-sizing: border-box;
  height: 20px;
  padding: 0 8px;
  border-radius: 999px;
  background: ${T.bgPrimary};
  border: 1px solid ${T.brand200};
  font-family: ${T.fontUi};
  font-size: 11px;
  line-height: 18px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: ${T.textSecondary};
`;
const Spacer = styled.span`
  flex: 1;
`;
const AcceptButton = styled.button`
  flex: none;
  height: 28px;
  padding: 0 16px;
  border: none;
  background: ${T.brand};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 12px;
  color: ${T.textPrimary};
  cursor: pointer;
`;
const RejectButton = styled(AcceptButton)`
  padding: 0 14px;
  background: ${T.borderSubtle};
`;
const Toolbar = styled.div`
  flex: none;
  height: 38px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 8px 0 16px;
  border-bottom: 1px solid ${T.borderSubtle};
`;
const Overline = styled.div`
  font-family: ${T.fontUi};
  font-size: 11px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${T.textSecondary};
`;
const ToolbarDivider = styled.div`
  width: 1px;
  height: 18px;
  background: ${T.borderSubtle};
  margin: 0 4px;
`;
const IconButton = styled.button`
  width: 26px;
  height: 26px;
  border: none;
  background: transparent;
  border-radius: ${T.radiusS};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: rgba(19, 29, 36, 0.04);
  }
  &:disabled {
    opacity: 0.38;
    cursor: default;
  }
`;
const EditorHost = styled.div`
  flex: 1;
  min-height: 0;
  overflow: hidden;
`;
const ExplainRow = styled.div`
  flex: none;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px 10px 14px;
  background: ${T.brand25};
  border-top: 1px solid ${T.brand200};
`;
const ExplainIcon = styled(SparkleIcon)`
  margin-top: 2px;
  flex: none;
`;
const ExplainText = styled.div`
  flex: 1;
  min-width: 0;
`;
const ExplainTitle = styled.div`
  font-family: ${T.fontUi};
  font-size: 11px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${T.brand800};
`;
const ExplainBody = styled.div`
  margin-top: 6px;
  font-family: ${T.fontUi};
  font-size: 12px;
  line-height: 18px;
  color: ${T.textPrimary};
`;
const ExplainError = styled.span`
  color: ${T.negative};
`;
const ExplainClose = styled.button`
  width: 24px;
  height: 24px;
  flex: none;
  border: none;
  background: transparent;
  border-radius: ${T.radiusS};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
`;
const ErrorRow = styled.div`
  flex: none;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 14px;
  background: ${T.negativeBg};
  border-top: 1px solid ${T.borderSubtle};
`;
const ErrorIcon = styled(WarningIcon)`
  margin-top: 2px;
  flex: none;
`;
const ErrorText = styled.div`
  font-family: ${T.fontUi};
  font-size: 12px;
  line-height: 18px;
  color: ${T.textPrimary};
`;
const Footer = styled.div`
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px 6px 14px;
  border-top: 1px solid ${T.borderSubtle};
  background: ${T.bgPrimary};
`;
const StatusPill = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: ${T.fontUi};
  font-size: 12px;
  color: ${({ $color }) => $color};
`;
const StatusDot = styled.span<{ $color: string }>`
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
`;
const CursorText = styled.span`
  font-family: ${T.fontUi};
  font-size: 12px;
  color: ${T.textTertiary};
`;
const ToggleButton = styled.button<{ $on: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 10px;
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 12px;
  color: ${T.textPrimary};
  border: 1px solid ${({ $on }) => ($on ? T.brand : T.borderDefault)};
  background: ${({ $on }) => ($on ? T.brand50 : T.bgPrimary)};
  cursor: pointer;

  &:disabled {
    opacity: 0.38;
    cursor: not-allowed;
  }
`;
