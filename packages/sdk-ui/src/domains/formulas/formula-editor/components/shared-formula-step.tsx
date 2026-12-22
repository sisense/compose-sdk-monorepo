import { useCallback, useEffect, useRef, useState } from 'react';

import styled from '@emotion/styled';

import { useAiContextEnabled } from '../hooks/use-ai-context-enabled';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { tokens as T } from '../tokens';
import type { SharedFormula, SharedFormulaDetails } from '../types';
import { scrollArea } from './common-styles';
import { ReachNote, SaveError } from './flow-footer';
import { FormulaText, WRAP_LONG_RUNS } from './formula-text';
import {
  StepFieldError as FieldError,
  stepFocusRing as focusRing,
  StepLabel as Label,
  StepInput as NameInput,
  StepActionButton,
  StepBackButton,
  StepBody,
  StepColumn,
  StepFooter,
  StepNote,
  ViewRoot,
} from './step-styles';

/** Fusion's own Save as Shared Formula dialog takes 1000 characters of AI context by default. */
const AI_CONTEXT_MAX = 1000;

/** Fusion's own dialog takes no shorter name. */
export const NAME_MIN = 3;

/** The shared-formulas API stores names of at most 200 characters. */
export const NAME_MAX = 200;

/** Keep descriptions to a blurb — the detail belongs in AI context. */
const DESCRIPTION_MAX = 300;

/** Below this many characters left, the counter starts warning. */
const COUNTER_WARN_AT = 10;

/** The step's fields as typed, untrimmed. */
export interface SharedFormulaStepDraft {
  name: string;
  description: string;
  aiContext: string;
}

/**
 * Props for {@link SharedFormulaStep}.
 */
export interface SharedFormulaStepProps {
  /** The expression being saved, shown read-only. */
  expression: string;
  /**
   * An existing formula, to edit its name, description and AI context (Edit details); omit to save
   * a new one.
   */
  formula?: SharedFormula;
  /** Suggested name for a new formula (for example, the AI prompt that produced it). */
  defaultName?: string;
  /** Rejection message from the last save attempt, shown in a bar above the footer. */
  error?: string | null;
  /**
   * The last save's rejection when it is the name's — another formula of the data source has it:
   * shown under Name, which takes the focus, until the name is changed.
   */
  nameError?: string | null;
  /** Whether a save is in flight; the Save button is inactive and reads "Saving…". */
  busy?: boolean;
  /**
   * How far a change to an existing formula reaches — "Changes apply to all 12 places that use it"
   * — read at the start of the footer; empty while nothing uses it.
   */
  reach?: string;
  /**
   * The label of the step's way back while editing: "Cancel" by default; "Back" when this step is
   * the second of the Edit wizard and goes back to the formula.
   */
  backLabel?: string;
  /**
   * What the step's way back is while editing, which names its test id: `cancel` by default;
   * `back` with the Edit wizard's second step. Not read from the label, which is translated.
   */
  backAction?: 'back' | 'cancel';
  /**
   * Whether the dialog is its small size: the step's spacing is then tighter. The formula wraps the
   * same way in both sizes.
   */
  compact?: boolean;
  /**
   * Called with the trimmed details when Save (or Enter in the name field) is pressed with a name;
   * an empty description or AI context is left out.
   */
  onSubmit: (details: SharedFormulaDetails) => void;
  /**
   * Called on Back — Cancel while editing an existing formula — or Escape inside the form: the step
   * closes, and what was typed is dropped.
   */
  onBack: () => void;
  /**
   * Called with the fields as they are typed, and once when the step opens: for an owner that opens
   * the step again with them (`formula`), as the Edit wizard does after Back and Next.
   */
  onDraftChange?: (draft: SharedFormulaStepDraft) => void;
}

/** Props for {@link MetadataField}. */
interface MetadataFieldProps {
  /** Id of the textarea, which its label points at. */
  id: string;
  /** Field label; "(optional)" is appended to it. */
  label: string;
  /** Current text. */
  value: string;
  /**
   * Maximum length; typing stops at it, and the counter shows what is left. A value that is already
   * longer (saved through the API, say) is never cut: the counter shows how far over it is.
   */
  max: number;
  /** Hint shown while the field is empty. */
  placeholder: string;
  /** Called with the new text, cut to `max` characters unless the value was already over it. */
  onChange: (next: string) => void;
}

/**
 * An optional long-text field with a remaining-character counter. Description and AI context share
 * this so they keep the same fixed height and behaviour — the box never resizes, long content
 * scrolls inside it.
 *
 * @param props - Component props.
 * @returns The labelled textarea with its counter.
 */
function MetadataField(props: MetadataFieldProps) {
  const { id, label, value, max, placeholder, onChange } = props;
  const { t } = useEditorTranslation();
  const left = max - value.length;
  const over = left < 0;
  return (
    <MetadataBox>
      <Label htmlFor={id}>
        {label} <OptionalMark>{t('formulaEditor.sharedFormulas.fields.optional')}</OptionalMark>
      </Label>
      <TextArea
        id={id}
        value={value}
        onChange={(event) => onChange(over ? event.target.value : event.target.value.slice(0, max))}
        placeholder={placeholder}
        aria-invalid={over}
        aria-describedby={`${id}-count`}
      />
      <Counter id={`${id}-count`} $warn={left <= COUNTER_WARN_AT}>
        {over
          ? t('formulaEditor.sharedFormulas.save.charactersOver', { count: -left })
          : t('formulaEditor.sharedFormulas.save.charactersLeft', { count: left })}
      </Counter>
    </MetadataBox>
  );
}

/**
 * Save as shared (Details, in Create formula) — a step in the editor's own frame, not a dialog over it: the editor's
 * title bar shows Back and the path, this fills the body and the footer. Name is the ONLY required
 * field — description and AI context are optional metadata — so the step can be completed in one
 * keystroke while still capturing what makes a shared formula useful to the next person (and to AI
 * features).
 *
 * Edit details reuses the same form, filled in from `formula`: its footer reads how far a change
 * reaches, then offers Cancel and Save.
 *
 * @param props - Component props.
 * @returns The form and its footer, for the editor's body.
 */
export function SharedFormulaStep(props: SharedFormulaStepProps) {
  const {
    expression,
    formula,
    defaultName = '',
    error,
    nameError = null,
    busy = false,
    reach = '',
    backLabel,
    backAction = 'cancel',
    compact = false,
    onSubmit,
    onBack,
    onDraftChange,
  } = props;
  const { t } = useEditorTranslation();
  const editing = Boolean(formula);
  // Off, the field is not shown, and a formula's saved AI context goes back unchanged.
  const aiContextEnabled = useAiContextEnabled();
  const stepRef = useRef<HTMLDivElement | null>(null);
  const [name, setName] = useState(formula?.name ?? defaultName);
  const [description, setDescription] = useState(formula?.description ?? '');
  const [aiContext, setAiContext] = useState(formula?.aiContext ?? '');
  const [showNameError, setShowNameError] = useState(false);
  // The host's rejection of the name that typing has since dismissed; a save clears it.
  const [dismissedNameError, setDismissedNameError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    nameRef.current?.focus();
    nameRef.current?.select();
  }, []);

  useEffect(() => {
    if (nameError) nameRef.current?.focus();
  }, [nameError]);

  useEffect(() => {
    onDraftChange?.({ name, description, aiContext });
  }, [name, description, aiContext, onDraftChange]);

  const trimmedName = name.trim();
  // What the form says of the name before a save; the host's rejection, `nameError`, comes after.
  // Too long only when the step opened with such a name: the field lets in no more.
  const nameProblem =
    trimmedName.length === 0
      ? t('formulaEditor.sharedFormulas.save.nameRequired')
      : trimmedName.length < NAME_MIN
      ? t('formulaEditor.sharedFormulas.save.nameTooShort', { count: NAME_MIN })
      : trimmedName.length > NAME_MAX
      ? t('formulaEditor.sharedFormulas.save.nameTooLong', { count: NAME_MAX })
      : null;
  const nameTaken = Boolean(nameError) && nameError !== dismissedNameError;
  // Save waits until a field that came in over its limit is cut down to fit.
  // A hidden AI context cannot be cut down, so it never holds Save back.
  const overLimit =
    description.length > DESCRIPTION_MAX || (aiContextEnabled && aiContext.length > AI_CONTEXT_MAX);

  const handleSubmit = useCallback(() => {
    // Enter in the name field must not send a second save while one is in flight.
    if (busy || overLimit) return;
    if (nameProblem) {
      setShowNameError(true);
      nameRef.current?.focus();
      return;
    }
    setDismissedNameError(null);
    onSubmit({
      name: trimmedName,
      expression,
      description: description.trim() || undefined,
      aiContext: aiContext.trim() || undefined,
    });
  }, [busy, overLimit, nameProblem, trimmedName, expression, description, aiContext, onSubmit]);

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      // Only from inside the form: a key pressed in something portalled above it is its own.
      if (event.key === 'Escape' && stepRef.current?.contains(event.target as Node)) {
        // Handled: the dialog must not take the same press as a second step back.
        event.preventDefault();
        onBack();
      }
      // Enter submits from the single-line name field only; the textareas need it for newlines, and
      // an IME needs it to confirm a candidate.
      if (
        event.key === 'Enter' &&
        event.target === nameRef.current &&
        !event.nativeEvent.isComposing
      ) {
        handleSubmit();
      }
    },
    [onBack, handleSubmit],
  );

  return (
    <ViewRoot data-testid="csdk-formula-editor-shared-view">
      <StepBody ref={stepRef} onKeyDown={onKeyDown}>
        <FieldsColumn $compact={compact}>
          <div>
            <Label htmlFor="csdk-sf-name">{t('formulaEditor.sharedFormulas.fields.name')}</Label>
            <NameInput
              id="csdk-sf-name"
              ref={nameRef}
              value={name}
              // Fixed while it saves: a name typed meanwhile would take the answer meant for the one sent.
              readOnly={busy}
              onChange={(event) => {
                setName(event.target.value);
                setShowNameError(false);
                setDismissedNameError(nameError);
              }}
              placeholder={t('formulaEditor.sharedFormulas.save.namePlaceholder')}
              maxLength={NAME_MAX}
              $invalid={(showNameError && Boolean(nameProblem)) || nameTaken}
              aria-required="true"
              aria-invalid={(showNameError && Boolean(nameProblem)) || nameTaken}
              // The reason, read out with the field once focus comes back to it.
              aria-describedby={
                [
                  showNameError && nameProblem && 'csdk-sf-name-error',
                  nameTaken && 'csdk-sf-name-taken',
                ]
                  .filter(Boolean)
                  .join(' ') || undefined
              }
            />
            {showNameError && nameProblem && (
              <FieldError id="csdk-sf-name-error">{nameProblem}</FieldError>
            )}
            {nameTaken && (
              <FieldError id="csdk-sf-name-taken" role="alert">
                {nameError}
              </FieldError>
            )}
          </div>

          <FormulaField $compact={compact}>
            <Label as="div">{t('formulaEditor.sharedFormulas.fields.formula')}</Label>
            <FormulaPreview>
              <FormulaText text={expression} />
            </FormulaPreview>
          </FormulaField>

          <MetadataField
            id="csdk-sf-description"
            label={t('formulaEditor.sharedFormulas.fields.description')}
            value={description}
            max={DESCRIPTION_MAX}
            placeholder={t('formulaEditor.sharedFormulas.save.descriptionPlaceholder')}
            onChange={setDescription}
          />

          {aiContextEnabled && (
            <MetadataField
              id="csdk-sf-ai-context"
              label={t('formulaEditor.sharedFormulas.fields.aiContext')}
              value={aiContext}
              max={AI_CONTEXT_MAX}
              placeholder={t('formulaEditor.sharedFormulas.save.aiContextPlaceholder')}
              onChange={setAiContext}
            />
          )}
        </FieldsColumn>
      </StepBody>

      {error && <SaveError message={error} />}
      <StepFooter>
        {editing && (
          <>
            <ReachNote text={reach} />
            <StepBackButton
              type="button"
              onClick={onBack}
              data-testid={`csdk-formula-editor-${backAction}-button`}
            >
              {backLabel ?? t('formulaEditor.common.cancel')}
            </StepBackButton>
            <StepActionButton
              type="button"
              disabled={busy || overLimit}
              onClick={handleSubmit}
              data-testid="csdk-formula-editor-save-button"
            >
              {busy ? t('formulaEditor.common.saving') : t('formulaEditor.common.save')}
            </StepActionButton>
          </>
        )}
        {!editing && (
          <>
            {/* Empty, it keeps the buttons at the footer's end: who may see the formula is up to
                its shares, set on the Formulas page. */}
            <StepNote />
            <StepBackButton
              type="button"
              onClick={onBack}
              data-testid="csdk-formula-editor-back-button"
            >
              {t('formulaEditor.common.back')}
            </StepBackButton>
            <StepActionButton
              type="button"
              disabled={busy || overLimit}
              onClick={handleSubmit}
              data-testid="csdk-formula-editor-save-button"
            >
              {busy ? t('formulaEditor.common.saving') : t('formulaEditor.common.save')}
            </StepActionButton>
          </>
        )}
      </StepFooter>
    </ViewRoot>
  );
}

SharedFormulaStep.displayName = 'SharedFormulaStep';

const OptionalMark = styled.span`
  letter-spacing: 0;
  text-transform: none;
`;
// The two long-text fields share the step's spare height equally, so the form fills the dialog in
// the large size and keeps at least its minimum in the small one, where the step scrolls.
const MetadataBox = styled.div`
  /* Shares the step's spare height with its twin, and never shrinks below its label, a 48px field
     and its counter: a step too short for them scrolls instead of laying one field over the next. */
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
`;
const TextArea = styled.textarea`
  width: 100%;
  box-sizing: border-box;
  /* Small: takes the step's spare height and gives it back when the step is short, so the step
     never has to scroll. Large: a fixed height of five lines. Either way it can be dragged taller or
     shorter by hand (vertically only, so it never leaves the step's width); overflowing content
     scrolls inside it. */
  flex: 1 1 auto;
  min-height: 48px;
  resize: vertical;
  overflow-y: auto;
  padding: 6px 8px;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  line-height: 18px;
  color: ${T.textPrimary};
  outline: none;
  ${focusRing}
  /* Over its limit, as the name field when it is invalid: red, with the focus too. */
  &[aria-invalid='true'] {
    border-color: ${T.negative};
  }
`;
// The step's fields, spread over the body's height — at either dialog size — with the space between
// them justified and the text areas taking what is left, so the step neither scrolls nor leaves
// empty bands above and below.
const FieldsColumn = styled(StepColumn)<{ $compact: boolean }>`
  justify-content: space-between;
  gap: ${({ $compact }) => ($compact ? '20px' : '24px')};
  padding: 24px;
  min-height: 0;
`;
/** The formula's label and box. */
const FormulaField = styled.div<{ $compact: boolean }>`
  flex: none;
  min-height: 0;
  display: flex;
  flex-direction: column;
`;
/** Lines of a long formula the box shows before it scrolls. */
const PREVIEW_LINES = 3;
const PREVIEW_LINE_HEIGHT = 26;
const FormulaPreview = styled.div`
  /* As the formula reads in the editor: its code font and size, its 26px lines. The sides line up
     with the text inside the fields around it. */
  padding: 4px 9px;
  /* Not a field: a flat fill with no outline, so it does not read as something to click or type in,
     on a light surface or on a dark one. */
  background: ${T.bgSunken};
  border-radius: ${T.radiusS};
  cursor: default;
  user-select: text;
  font-family: ${T.fontCode};
  font-size: 13px;
  line-height: ${PREVIEW_LINE_HEIGHT}px;
  color: ${T.textPrimary};
  /* A long formula wraps, its own line breaks kept, and never scrolls sideways; past three lines
     the box scrolls down. */
  box-sizing: border-box;
  min-height: 36px;
  max-height: ${PREVIEW_LINES * PREVIEW_LINE_HEIGHT + 8}px;
  flex: none;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-x: hidden;
  overflow-y: auto;
  ${scrollArea}
  ${WRAP_LONG_RUNS}
  /* The chips at the editor's 13px, not the 12px they have in running text. */
  & span {
    font-size: inherit;
  }
`;
const Counter = styled.div<{ $warn: boolean }>`
  margin-top: 6px;
  text-align: right;
  font-family: ${T.fontUi};
  font-size: 12px;
  color: ${({ $warn }) => ($warn ? T.negative : T.textTertiary)};
`;
