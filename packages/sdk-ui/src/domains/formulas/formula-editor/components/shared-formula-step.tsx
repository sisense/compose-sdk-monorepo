/* eslint-disable i18next/no-literal-string -- design impl: user-facing strings pending i18n wiring */
import { useCallback, useEffect, useRef, useState } from 'react';

import { css } from '@emotion/react';
import styled from '@emotion/styled';

import { tokens as T } from '../tokens';
import type { SharedFormula, SharedFormulaDetails } from '../types';
import { FormulaText } from './formula-text';
import { SaveIcon, WarningIcon } from './icons';
import {
  StepActionButton,
  StepBackButton,
  StepBody,
  StepColumn,
  StepFooter,
  StepNote,
} from './step-styles';

/** Fusion caps its own `aiContext` at 500 characters; match it so the two round-trip. */
const AI_CONTEXT_MAX = 500;

/** Keep descriptions to a blurb — the detail belongs in AI context. */
const DESCRIPTION_MAX = 300;

/** Below this many characters left, the counter starts warning. */
const COUNTER_WARN_AT = 10;

/**
 * Props for {@link SharedFormulaStep}.
 */
export interface SharedFormulaStepProps {
  /** The expression being saved, shown read-only. */
  expression: string;
  /** Pre-fills the form; pass an existing formula to update it, omit to create a new one. */
  formula?: SharedFormula;
  /** Suggested name for a new formula (for example, the AI prompt that produced it). */
  defaultName?: string;
  /** Rejection message from the last save attempt, shown above the footer. */
  error?: string | null;
  /**
   * Consequence of this save, stated before it is applied — for an edit, how many places pick up
   * the new definition.
   */
  notice?: string;
  /** Whether a save is in flight; the Save button is inactive and reads "Saving…". */
  busy?: boolean;
  /**
   * Called with the trimmed details when Save (or Enter in the name field) is pressed with a name;
   * an empty description or AI context is left out.
   */
  onSubmit: (details: SharedFormulaDetails) => void;
  /** Called on Back, or Escape inside the form: the step closes and the formula is back. */
  onBack: () => void;
}

/** Props for {@link MetadataField}. */
interface MetadataFieldProps {
  /** Id of the textarea, which its label points at. */
  id: string;
  /** Field label; "(optional)" is appended to it. */
  label: string;
  /** Current text. */
  value: string;
  /** Maximum length; longer input is cut to it, and the counter shows what is left. */
  max: number;
  /** Hint shown while the field is empty. */
  placeholder: string;
  /** Called with the new text, already cut to `max` characters. */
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
  const left = max - value.length;
  return (
    <div>
      <Label htmlFor={id}>
        {label} <OptionalMark>(optional)</OptionalMark>
      </Label>
      <TextArea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value.slice(0, max))}
        placeholder={placeholder}
      />
      <Counter $warn={left <= COUNTER_WARN_AT}>{left} characters left</Counter>
    </div>
  );
}

/**
 * "Save to shared formulas" — a step in the editor's own frame, not a dialog over it: the editor's
 * title bar shows Back and the path, this fills the body and the footer. Name is the ONLY required
 * field — description and AI context are optional metadata — so the step can be completed in one
 * keystroke while still capturing what makes a shared formula useful to the next person (and to AI
 * features).
 *
 * Updating an existing formula reuses the same step; `formula.oid` is what tells the caller to
 * update rather than create.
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
    notice,
    busy = false,
    onSubmit,
    onBack,
  } = props;
  const isUpdate = Boolean(formula?.oid);
  const stepRef = useRef<HTMLDivElement | null>(null);
  const [name, setName] = useState(formula?.name ?? defaultName);
  const [description, setDescription] = useState(formula?.description ?? '');
  const [aiContext, setAiContext] = useState(formula?.aiContext ?? '');
  const [showNameError, setShowNameError] = useState(false);
  const nameRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    nameRef.current?.focus();
    nameRef.current?.select();
  }, []);

  const trimmedName = name.trim();
  const nameMissing = trimmedName.length === 0;

  const handleSubmit = useCallback(() => {
    // Enter in the name field must not send a second save while one is in flight.
    if (busy) return;
    if (nameMissing) {
      setShowNameError(true);
      nameRef.current?.focus();
      return;
    }
    onSubmit({
      name: trimmedName,
      expression,
      description: description.trim() || undefined,
      aiContext: aiContext.trim() || undefined,
    });
  }, [busy, nameMissing, trimmedName, expression, description, aiContext, onSubmit]);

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
    <>
      <StepBody ref={stepRef} onKeyDown={onKeyDown}>
        <StepColumn>
          {notice && <Notice>{notice}</Notice>}

          <div>
            <Label htmlFor="csdk-sf-name">Name</Label>
            <NameInput
              id="csdk-sf-name"
              ref={nameRef}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setShowNameError(false);
              }}
              placeholder="e.g. Revenue Growth YoY"
              $invalid={showNameError && nameMissing}
              aria-required="true"
              aria-invalid={showNameError && nameMissing}
            />
            {showNameError && nameMissing && <FieldError>Name is required.</FieldError>}
          </div>

          <div>
            <Label as="div">Formula</Label>
            <FormulaPreview>
              <FormulaText text={expression} />
            </FormulaPreview>
          </div>

          <MetadataField
            id="csdk-sf-description"
            label="Description"
            value={description}
            max={DESCRIPTION_MAX}
            placeholder="Describe what this formula calculates and when to use it…"
            onChange={setDescription}
          />

          <MetadataField
            id="csdk-sf-ai-context"
            label="AI context"
            value={aiContext}
            max={AI_CONTEXT_MAX}
            placeholder="Tell AI features what this formula means, its caveats, and when to prefer it…"
            onChange={setAiContext}
          />

          {error && (
            <SubmitError>
              <ErrorIcon size={14} color={T.negative} />
              {error}
            </SubmitError>
          )}
        </StepColumn>
      </StepBody>

      <StepFooter>
        <StepNote>Visible to all team members</StepNote>
        <StepBackButton type="button" onClick={onBack}>
          Back
        </StepBackButton>
        <StepActionButton type="button" disabled={busy} onClick={handleSubmit}>
          <SaveIcon color={T.textPrimary} />
          {busy ? 'Saving…' : isUpdate ? 'Update shared formula' : 'Save'}
        </StepActionButton>
      </StepFooter>
    </>
  );
}

SharedFormulaStep.displayName = 'SharedFormulaStep';

const Label = styled.label`
  display: block;
  margin-bottom: 6px;
  font-family: ${T.fontDisplay};
  font-size: 11px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${T.textSecondary};
`;
const OptionalMark = styled.span`
  letter-spacing: 0;
  text-transform: none;
`;
// Focused like the token card's name field while it is renamed; an invalid field keeps its red
// border.
const focusRing = css`
  &:focus:not([aria-invalid='true']) {
    border-color: ${T.brand500};
    box-shadow: ${T.shadowFocus};
  }
`;
const NameInput = styled.input<{ $invalid: boolean }>`
  width: 100%;
  box-sizing: border-box;
  height: 34px;
  padding: 0 10px;
  border: 1px solid ${({ $invalid }) => ($invalid ? T.negative : T.borderDefault)};
  border-radius: ${T.radiusS};
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${T.textPrimary};
  outline: none;
  ${focusRing}
`;
const TextArea = styled.textarea`
  width: 100%;
  box-sizing: border-box;
  /* Fixed and equal for both long-text fields: the dialog's shape stays predictable, and
     overflowing content scrolls rather than letting the user drag a field down to an unusable size. */
  height: 84px;
  resize: none;
  overflow-y: auto;
  padding: 8px 10px;
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusS};
  font-family: ${T.fontDisplay};
  font-size: 13px;
  line-height: 18px;
  color: ${T.textPrimary};
  outline: none;
  ${focusRing}
`;
const FormulaPreview = styled.div`
  padding: 8px 10px;
  background: ${T.bgSubtle};
  border: 1px solid ${T.borderSubtle};
  border-radius: ${T.radiusS};
  font-family: ${T.fontCode};
  font-size: 12px;
  line-height: 20px;
  color: ${T.textPrimary};
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 120px;
  overflow-y: auto;
`;
const Counter = styled.div<{ $warn: boolean }>`
  margin-top: 4px;
  text-align: right;
  font-family: ${T.fontUi};
  font-size: 11px;
  color: ${({ $warn }) => ($warn ? T.negative : T.textTertiary)};
`;
const FieldError = styled.div`
  margin-top: 4px;
  font-family: ${T.fontUi};
  font-size: 12px;
  color: ${T.negative};
`;
const Notice = styled.div`
  padding: 8px 10px;
  background: ${T.brand25};
  border: 1px solid ${T.brand};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 12px;
  line-height: 17px;
  color: ${T.textPrimary};
`;
const SubmitError = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: ${T.negativeBg};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 12px;
  color: ${T.negative};
`;
const ErrorIcon = styled(WarningIcon)`
  flex: none;
`;
