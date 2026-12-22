import styled from '@emotion/styled';

import type { ValidateFormulaOptions } from '../core/client-validation';
import { CodeEditor, type CodeEditorHandle, type CodeEditorProps } from '../engine/code-editor';
import type { FormulaSuggestions } from '../engine/codemirror/autocomplete';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { tokens as T } from '../tokens';
import type { FormulaColumn, FunctionEntry } from '../types';
import { sweep } from './common-styles';
import { CloseIcon, FormatIcon, RedoIcon, SparkleIcon, UndoIcon } from './icons';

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
  onHistoryChange: (s: { canUndo: boolean; canRedo: boolean }) => void;
  /** Which formula the editor holds; see `CodeEditorProps.historyKey`. */
  historyKey?: string;
  /** See `CodeEditorProps.tokenFilters`. */
  tokenFilters?: CodeEditorProps['tokenFilters'];
  /** See `CodeEditorProps.onTokenFiltersChange`. */
  onTokenFiltersChange?: CodeEditorProps['onTokenFiltersChange'];
  editable?: boolean;
  catalog: FunctionEntry[];
  columns: FormulaColumn[];
  /** Passed to the editor's lint; see `CodeEditorProps.validation`. */
  validation?: ValidateFormulaOptions;
  columnsWithFilters?: string[];
  /** Each filter in words, by column name: the tooltip of the chip's funnel. */
  filterTexts?: Readonly<Record<string, string>>;
  onChipClick: (name: string, el: HTMLElement, from: number) => void;
  onChipHover?: (name: string, el: HTMLElement, from: number) => void;
  onChipHoverEnd?: () => void;
  /** See `CodeEditorProps.otherCardOpen`. */
  otherCardOpen?: boolean;
  /** See `CodeEditorProps.suggestions`. */
  suggestions?: FormulaSuggestions;
  /** See `CodeEditorProps.onPaste`. */
  onPaste?: (names: string[]) => void;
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
    errorCount,
    errorMessage,
    explainEnabled,
    explain,
  } = props;
  const { t } = useEditorTranslation();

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
          <AiLabel>{t('formulaEditor.ai.suggestion.title')}</AiLabel>
          <NotInsertedPill title={t('formulaEditor.ai.suggestion.notInserted')}>
            {t('formulaEditor.ai.suggestion.notInserted')}
          </NotInsertedPill>
          <Spacer />
          <AcceptButton type="button" onClick={onAccept}>
            {t('formulaEditor.ai.suggestion.accept')}
          </AcceptButton>
          <RejectButton
            type="button"
            title={t('formulaEditor.ai.suggestion.rejectHint')}
            onClick={onReject}
          >
            {t('formulaEditor.ai.suggestion.reject')}
          </RejectButton>
        </DecideHeader>
      ) : (
        <Toolbar>
          <Overline>{t('formulaEditor.formulaCard.toolbar.title')}</Overline>
          <Spacer as="div" />
          <IconBtn
            title={t('formulaEditor.formulaCard.toolbar.undo')}
            disabled={!canUndo}
            onClick={onUndo}
          >
            <UndoIcon color={T.iconPrimary} />
          </IconBtn>
          <IconBtn
            title={t('formulaEditor.formulaCard.toolbar.redo')}
            disabled={!canRedo}
            onClick={onRedo}
          >
            <RedoIcon color={T.iconPrimary} />
          </IconBtn>
          <ToolbarDivider />
          <IconBtn title={t('formulaEditor.formulaCard.toolbar.format')} onClick={onFormat}>
            <FormatIcon color={T.iconPrimary} />
          </IconBtn>
        </Toolbar>
      )}

      <EditorHost>
        <CodeEditor
          ref={editorRef}
          value={props.value}
          onChange={props.onChange}
          onHistoryChange={props.onHistoryChange}
          historyKey={props.historyKey}
          tokenFilters={props.tokenFilters}
          onTokenFiltersChange={props.onTokenFiltersChange}
          editable={props.editable ?? !decide}
          catalog={props.catalog}
          columns={props.columns}
          validation={props.validation}
          columnsWithFilters={props.columnsWithFilters}
          filterTexts={props.filterTexts}
          onChipClick={props.onChipClick}
          onChipHover={props.onChipHover}
          onChipHoverEnd={props.onChipHoverEnd}
          otherCardOpen={props.otherCardOpen}
          suggestions={props.suggestions}
          onPaste={props.onPaste}
          placeholder={props.placeholder}
          autoFocus
        />
      </EditorHost>

      {explain.active && (
        <ExplainRow>
          <ExplainIcon color={T.brand800} />
          <ExplainText>
            <ExplainTitle>{t('formulaEditor.ai.explain.title')}</ExplainTitle>
            <ExplainBody>
              {explain.busy && t('formulaEditor.ai.explain.busy')}
              {!explain.busy && explain.error && <ExplainError>{explain.error}</ExplainError>}
              {!explain.busy && !explain.error && explain.result}
            </ExplainBody>
          </ExplainText>
          <ExplainClose
            type="button"
            title={t('formulaEditor.ai.explain.close')}
            onClick={explain.onClose}
          >
            <CloseIcon size={14} color={T.brand800} />
          </ExplainClose>
        </ExplainRow>
      )}

      <Footer>
        {statusKind === 'valid' && (
          <>
            <StatusPill $color={T.positiveText} data-testid="csdk-formula-editor-status-valid">
              <StatusDot $color={T.positive} />
              {t('formulaEditor.formulaCard.status.valid')}
            </StatusPill>
          </>
        )}
        {statusKind === 'empty' && (
          <>
            <StatusPill $color={T.textTertiary} data-testid="csdk-formula-editor-status-empty">
              <StatusDot $color={T.borderStrong} />
              {t('formulaEditor.formulaCard.status.empty')}
            </StatusPill>
          </>
        )}
        {statusKind === 'error' && (
          // The message and the count in one line, where a separate band and a second line said
          // the same thing twice.
          <ErrorPill $color={T.negative} data-testid="csdk-formula-editor-status-error">
            <StatusDot $color={T.negative} />
            <StatusMessage>
              {errorMessage && errorCount !== undefined && errorCount > 1
                ? t('formulaEditor.formulaCard.status.errorWithMore', {
                    message: errorMessage,
                    count: errorCount - 1,
                    interpolation: { escapeValue: false },
                  })
                : errorMessage ||
                  t('formulaEditor.formulaCard.status.errorCount', { count: errorCount })}
            </StatusMessage>
          </ErrorPill>
        )}
        <Spacer />

        {explainEnabled && (
          <ToggleBtn
            on={explain.active}
            disabled={decide || statusKind === 'empty'}
            title={
              statusKind === 'empty'
                ? t('formulaEditor.ai.explain.hintEmpty')
                : t('formulaEditor.ai.explain.hint')
            }
            onClick={explain.onToggle}
          >
            <SparkleIcon size={16} color={explain.active ? T.brand800 : T.iconPrimary} />
            {t('formulaEditor.ai.explain.button')}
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
  font-size: 13px;
  color: ${T.brandText};
  cursor: pointer;
`;
const RejectButton = styled(AcceptButton)`
  padding: 0 14px;
  background: ${T.secondaryFill};
  color: ${T.secondaryText};
`;
const Toolbar = styled.div`
  flex: none;
  /* 36px, so the line under it meets the line under the panel's tabs beside it (6px of padding, the
     card's border, this row and its own border make 44). */
  height: 36px;
  display: flex;
  align-items: center;
  gap: 4px;
  /* The 26px buttons sit 5px from the top and the bottom, and 5px from the card's right edge, so the
     last glyph (5.5px inside its button) is as far from the card's top as from its side. */
  padding: 0 5px 0 16px;
  border-bottom: 1px solid ${T.borderSubtle};
`;
const Overline = styled.div`
  /* A panel's title in the regular body text style. */
  font-family: ${T.fontUi};
  font-size: 13px;
  font-weight: 400;
  color: ${T.textPrimary};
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
    background: ${T.hover};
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
  font-size: 13px;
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
  font-size: 11px;
  color: ${({ $color }) => $color};
`;
const StatusDot = styled.span<{ $color: string }>`
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
`;
/** An error's line height; its message stops at three of them. */
const ERROR_LINE = 15;
// An error's message (a server's can run long) scrolls past three lines, so the formula keeps its
// room; the dot stays by the first line.
const ErrorPill = styled(StatusPill)`
  align-items: flex-start;
  min-width: 0;
  & > :first-child {
    flex: none;
    margin-top: ${(ERROR_LINE - 7) / 2}px;
  }
`;
const StatusMessage = styled.span`
  max-height: ${3 * ERROR_LINE}px;
  overflow-y: auto;
  overflow-wrap: anywhere;
  line-height: ${ERROR_LINE}px;
`;
const ToggleButton = styled.button<{ $on: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 10px;
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.textPrimary};
  border: 1px solid ${({ $on }) => ($on ? T.brand : T.borderDefault)};
  background: ${({ $on }) => ($on ? T.brand50 : T.bgPrimary)};
  cursor: pointer;

  &:disabled {
    opacity: 0.38;
    cursor: not-allowed;
  }
`;
