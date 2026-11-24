import { useCallback, useEffect, useRef, useState } from 'react';

import type { DataSource } from '@sisense/sdk-data';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import { validateFormula } from '../core/client-validation';
import type {
  FormulaAiSuggestion,
  FormulaColumn,
  FormulaEditorProps,
  FunctionEntry,
} from '../types';
import { useFormulaAi } from './use-formula-ai';

/**
 * The "generate a formula from a prompt" surface (rendered in the AI bar).
 */
export interface FormulaGenerateFlow {
  busy: boolean;
  error: string | null;
  suggestion: FormulaAiSuggestion | null;
  run: (request: string) => void;
  accept: () => void;
  dismiss: () => void;
}

/**
 * The "explain the current formula" surface (rendered next to the formula).
 */
export interface FormulaExplainFlow {
  busy: boolean;
  error: string | null;
  result: string | null;
  run: () => void;
  dismiss: () => void;
}

/**
 * Orchestration for the editor's AI assist, split by surface.
 */
export interface FormulaAiController {
  /** Whether ANY AI surface is usable: at least one feature is on and has a backend. */
  enabled: boolean;
  /** Whether natural-language generation is offered. */
  canGenerate: boolean;
  /** Whether formula explanation is offered. */
  canExplain: boolean;
  generate: FormulaGenerateFlow;
  explain: FormulaExplainFlow;
}

/**
 * What {@link useFormulaAiController} needs: the editor state and the host's AI configuration.
 */
export interface FormulaAiControllerParams {
  /** Whether generation is switched on by configuration (a backend is still required). */
  generateEnabled: boolean;
  /** Whether explanation is switched on by configuration (a backend is still required). */
  explainEnabled: boolean;
  /** The formula as it stands; generation revises it and explanation explains it. */
  expression: string;
  /** The columns requests are grounded in; a suggestion is validated against them too. */
  columns: FormulaColumn[];
  /** The functions requests are grounded in; a suggestion is validated against them too. */
  catalog: FunctionEntry[];
  /** Whether the formula defines a measure or a calculated dimension. */
  outputType: 'measure' | 'calculatedDimension';
  /** The data source, passed on to the host's callbacks. */
  dataSource?: DataSource;
  /** The host's generation backend; without it the built-in gateway call is used. */
  onRequestAiFormula?: FormulaEditorProps['onRequestAiFormula'];
  /** The host's explanation backend; without it the built-in gateway call is used. */
  onExplainFormula?: FormulaEditorProps['onExplainFormula'];
  /** Applies an accepted suggestion to the editor (typically `setExpression` + refocus). */
  onApplyExpression: (expression: string) => void;
}

/**
 * Owns the AI-assist flow for the formula editor: picks the backend (a host-supplied
 * `onRequestAiFormula`/`onExplainFormula`, else the built-in {@link useFormulaAi} gateway call),
 * tracks busy/error/result state per surface, cancels in-flight requests, and client-validates a
 * generated candidate before the user accepts it. Generation and explanation are exposed as separate
 * surfaces so the editor can render each next to the control that triggers it (prompt bar vs formula).
 *
 * @param params - The editor state and host configuration; see {@link FormulaAiControllerParams}.
 * @returns Which surfaces are offered, plus the state and actions of each.
 */
export function useFormulaAiController(params: FormulaAiControllerParams): FormulaAiController {
  const {
    generateEnabled,
    explainEnabled,
    expression,
    columns,
    catalog,
    outputType,
    dataSource,
    onRequestAiFormula,
    onExplainFormula,
    onApplyExpression,
  } = params;

  const builtInAi = useFormulaAi({ columns, catalog, outputType });
  // A feature needs BOTH a switch and somewhere to send the request: a host callback, or the
  // connected instance's gateway.
  const canGenerate = generateEnabled && (!!onRequestAiFormula || builtInAi.isAvailable);
  const canExplain = explainEnabled && (!!onExplainFormula || builtInAi.isAvailable);
  const enabled = canGenerate || canExplain;

  const [busy, setBusy] = useState<false | 'generating' | 'explaining'>(false);
  const [suggestion, setSuggestion] = useState<FormulaAiSuggestion | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [explainError, setExplainError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Cancel any in-flight request on unmount.
  useEffect(() => () => abortRef.current?.abort(), []);

  // Starts a request, superseding any in flight and clearing all transient display (only one AI
  // operation is active at a time); returns the controller to check `aborted` against.
  const beginRequest = useCallback((kind: 'generating' | 'explaining') => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setGenerateError(null);
    setExplainError(null);
    setSuggestion(null);
    setExplanation(null);
    setBusy(kind);
    return controller;
  }, []);

  const endRequest = useCallback((controller: AbortController) => {
    if (abortRef.current === controller) {
      abortRef.current = null;
      setBusy(false);
    }
  }, []);

  const runGenerate = useCallback(
    (request: string) => {
      const controller = beginRequest('generating');
      void (async () => {
        try {
          const result = onRequestAiFormula
            ? await onRequestAiFormula(
                {
                  request,
                  currentExpression: expression,
                  columns,
                  catalog,
                  outputType,
                  dataSource,
                },
                controller.signal,
              )
            : await builtInAi.requestFormula(request, expression, controller.signal);
          if (controller.signal.aborted) return;
          const firstError = validateFormula(result.expression, catalog, columns).find(
            (d) => d.severity === 'error',
          );
          setSuggestion({
            expression: result.expression,
            explanation: result.explanation,
            warning: firstError?.message,
          });
        } catch (err) {
          if (!controller.signal.aborted) {
            setGenerateError(
              err instanceof Error
                ? err.message
                : i18nextInstance.t('formulaEditor.ai.errors.requestFailed'),
            );
          }
        } finally {
          endRequest(controller);
        }
      })();
    },
    [
      beginRequest,
      endRequest,
      onRequestAiFormula,
      expression,
      columns,
      catalog,
      outputType,
      dataSource,
      builtInAi,
    ],
  );

  const runExplain = useCallback(() => {
    if (!expression.trim()) return;
    const controller = beginRequest('explaining');
    void (async () => {
      try {
        const text = onExplainFormula
          ? await onExplainFormula({ expression, columns, dataSource }, controller.signal)
          : await builtInAi.explainFormula(expression, controller.signal);
        if (!controller.signal.aborted) setExplanation(text);
      } catch (err) {
        if (!controller.signal.aborted) {
          setExplainError(
            err instanceof Error
              ? err.message
              : i18nextInstance.t('formulaEditor.ai.errors.requestFailed'),
          );
        }
      } finally {
        endRequest(controller);
      }
    })();
  }, [beginRequest, endRequest, onExplainFormula, expression, columns, dataSource, builtInAi]);

  const acceptSuggestion = useCallback(() => {
    if (!suggestion) return;
    onApplyExpression(suggestion.expression);
    setSuggestion(null);
  }, [suggestion, onApplyExpression]);

  const dismissGenerate = useCallback(() => {
    if (busy === 'generating') abortRef.current?.abort();
    setSuggestion(null);
    setGenerateError(null);
  }, [busy]);

  const dismissExplain = useCallback(() => {
    if (busy === 'explaining') abortRef.current?.abort();
    setExplanation(null);
    setExplainError(null);
  }, [busy]);

  return {
    enabled,
    canGenerate,
    canExplain,
    generate: {
      busy: busy === 'generating',
      error: generateError,
      suggestion,
      run: runGenerate,
      accept: acceptSuggestion,
      dismiss: dismissGenerate,
    },
    explain: {
      busy: busy === 'explaining',
      error: explainError,
      result: explanation,
      run: runExplain,
      dismiss: dismissExplain,
    },
  };
}
