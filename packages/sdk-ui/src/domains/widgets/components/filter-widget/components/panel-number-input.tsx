/**
 * Numeric value entry inside a Condition filter panel.
 *
 * Uses `type="text"` with `inputMode="decimal"` so invalid input (e.g. `mkk`) can
 * land in the field and surface `filterEditor.validationErrors.invalidNumber` on
 * Apply — a native `type="number"` would silently drop non-numeric keystrokes.
 * No stepper: filter values are figures from the column, not counts to nudge.
 */
import { useState } from 'react';

import type { FieldRadius, FieldSize } from './design-tokens';
import { Field, FieldInput, resolveFieldState } from './field';
import type { FieldOwnProps } from './field';
import { useFieldId } from './use-field-id';
import { useHover } from './use-hover';

const PANEL_SIZE: FieldSize = 's';

/** Props of the number input shown in the filter panel. */
export type PanelNumberInputProps = {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  /** Accessible name when there is no visible label (e.g. Between min/max). */
  ariaLabel?: string;
  error?: FieldOwnProps['error'];
  radius?: FieldRadius;
  controlStyle?: FieldOwnProps['controlStyle'];
  dataTestId?: string;
  id?: string;
};

/**
 * Renders the number input shown in the filter panel.
 *
 * Used for the numeric Condition's single operand, chained operands and Between bounds. The
 * value stays a raw string; parsing and validation happen on Apply.
 *
 * @param props - Controlled string value and change handler, placeholder, accessible name,
 *   error state, field chrome, and test id (defaults to `filter-widget-condition-value`).
 * @returns The small, full-width panel field with its decimal-keyboard text input.
 */
export function PanelNumberInput(props: PanelNumberInputProps) {
  const {
    value,
    onChange,
    placeholder,
    ariaLabel,
    error,
    radius,
    controlStyle,
    dataTestId = 'filter-widget-condition-value',
    id,
  } = props;
  const fieldId = useFieldId(id);
  const inputId = `${fieldId}-input`;
  const errorId = `${fieldId}-error`;
  const invalid = Boolean(error);
  const message = typeof error === 'boolean' ? null : error;
  const { hovered, handlers } = useHover(false);
  const [focused, setFocused] = useState(false);
  const resolvedState = resolveFieldState({
    disabled: false,
    hovered,
    active: focused,
  });
  return (
    <Field
      error={error || undefined}
      errorId={message ? errorId : undefined}
      resolvedState={resolvedState}
      size={PANEL_SIZE}
      radius={radius}
      width="100%"
      controlStyle={controlStyle}
      boxProps={{
        ...handlers,
        onFocusCapture: () => setFocused(true),
        onBlurCapture: () => setFocused(false),
      }}
    >
      <FieldInput
        id={inputId}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        aria-describedby={message ? errorId : undefined}
        data-testid={dataTestId}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}
