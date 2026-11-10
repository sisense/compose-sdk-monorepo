import type { Attribute, CalculatedMeasure, DataSource, Filter, Measure } from '@sisense/sdk-data';

import type { AggregationOption } from './core/column-aggregations';

/**
 * Category a formula function belongs to. The five groups Fusion's own catalogue uses, in its
 * source order — `Sum` really does sit in Math and `Average` in Statistical.
 */
export type FunctionGroup = 'statistical' | 'text' | 'math' | 'datetime' | 'other';

/**
 * One form a function can take. Several forms are genuinely different functions: `MIN` returns the
 * smallest number, the earliest date, or the smallest aggregate per group.
 */
export interface FunctionSignature {
  /** The parameters as Fusion writes them: `<…>` required, `[…]` optional. */
  params: string;
  /** What this form does, when the forms differ enough to need saying. */
  description?: string;
}

/**
 * A formula function known to the editor (catalog entry).
 * @sisenseInternal
 */
export interface FunctionEntry {
  /** The keyword you type, and what a click inserts — `Avg`, `DupCount`, `Sqrt`. */
  name: string;
  /** What the list reads — `Average`, `Count All`, `Square root`. */
  displayName: string;
  group: FunctionGroup;
  signatures: FunctionSignature[];
  description: string;
  /** A qualification under the description — what `RANK`'s optional arguments default to. */
  note?: string;
  example?: string;
  /**
   * Whether the function survives on a Live model. A third of the catalogue does not, and today
   * that is invisible until the formula fails.
   */
  live?: boolean;
  /**
   * Availability in calculated-dimension mode: `yes` also, `only` exclusively. Absent means the
   * function is measure-only.
   */
  calculatedDimension?: 'yes' | 'only';
  /** Meaningful only inside a scope — `Prev`, `Next`, `Now`. */
  scopeOnly?: boolean;
}

/**
 * Data type of a selectable column, used for the icon and grouping.
 * @sisenseInternal
 */
export type FormulaColumnType = 'text' | 'numeric' | 'datetime' | 'measure';

/**
 * A field/measure a user can reference in a formula. `element` is the underlying
 * sdk-data object embedded into the calculated-measure context on submit.
 * @sisenseInternal
 */
export interface FormulaColumn {
  /** Display title, used as the bracket-token text, e.g. `Total Revenue` → `[Total Revenue]`. */
  name: string;
  type: FormulaColumnType;
  element: Attribute | Measure;
  /** Owning table/dataset, used to group the Columns list (Fusion-style). Defaults to "Columns". */
  table?: string;
  /**
   * The underlying column's real name, preserved when the reference is renamed to an alias. The chip
   * card shows this as the column identity (with `name` as the separate, editable display alias).
   */
  originalName?: string;
  /**
   * Whether the column is shared across tables (Fusion's `merged` flag — an ID or a join key). A
   * merged column enters a formula as raw data whatever its type says, so it is never summed by
   * default and its menu offers only *All items* and *Count unique*.
   */
  merged?: boolean;
  /**
   * How a token in the formula aggregates this column. Set on the entry the editor registers for a
   * token, not on the columns a host supplies: the aggregation is a property of the token, so
   * changing it rebinds the token rather than rewriting the formula around it. Absent means raw
   * data (*All items*).
   */
  aggregation?: AggregationOption;
  /** Whether the token carries a name the user typed, rather than the one generated from `aggregation`. */
  renamed?: boolean;
  /**
   * The element the column reads before an aggregation or a date level is applied. Kept on a bound
   * token so changing its aggregation rebinds from the original — a date dimension, not the level
   * attribute the token currently sits at.
   */
  sourceElement?: Attribute | Measure;
  /** Set on a token that references a shared formula, which the chip marks as such. */
  sharedFormula?: boolean;
}

/**
 * A reusable/shared formula available in the right panel.
 * @sisenseInternal
 */
export interface SharedFormula {
  name: string;
  expression: string;
  description?: string;
  /**
   * Free-text guidance for AI features — what the formula means and when to reach for it. Fusion
   * stores the same field on its shared formulas (`aiContext`), so the two stay interchangeable.
   */
  aiContext?: string;
  /** ISO timestamp of the last change, shown in the row tooltip when the instance reports one. */
  lastUpdated?: string;
  /** Display name of whoever owns it, resolved by the host; shown in the row tooltip. */
  ownerName?: string;
  /**
   * Server id. Present for formulas loaded from an instance, and what makes a formula editable and
   * deletable — an entry without one has never been saved.
   */
  oid?: string;
  /**
   * The fully-resolved calculated measure (with its own context) for a real shared formula loaded
   * from a Sisense instance. When present, selecting the entry loads the full definition into the
   * editor; otherwise only its `expression` is inserted.
   */
  measure?: CalculatedMeasure;
}

/**
 * The editable details of a shared formula, as collected by the save dialog. Only `name` is
 * required — everything else is optional metadata.
 * @sisenseInternal
 */
export interface SharedFormulaDetails {
  name: string;
  expression: string;
  description?: string;
  aiContext?: string;
  /**
   * The resolved measure for `expression`, supplied by the editor. A shared formula is stored with
   * its own JAQL context, and this is what carries the elements each `[token]` refers to — without
   * it a host can persist the text but not what it points at.
   */
  measure?: CalculatedMeasure;
}

/**
 * Structured result of an AI formula-generation request.
 * @sisenseInternal
 */
export interface AiFormulaResult {
  /** The generated JAQL formula expression. */
  expression: string;
  /** A short natural-language description of what the formula does. */
  explanation?: string;
}

/**
 * Payload passed to a host-supplied {@link FormulaEditorProps.onRequestAiFormula}.
 * @sisenseInternal
 */
export interface AiFormulaRequest {
  /** The user's natural-language request. */
  request: string;
  /** The formula currently in the editor (empty when generating from scratch). */
  currentExpression: string;
  /** Columns available for grounding. */
  columns: FormulaColumn[];
  /** Function catalog available for grounding (already filtered for the output type). */
  catalog: FunctionEntry[];
  /** Whether the formula produces a measure or a calculated dimension. */
  outputType: 'measure' | 'calculatedDimension';
  /** The active data source, if any. */
  dataSource?: DataSource;
}

/**
 * Payload passed to a host-supplied {@link FormulaEditorProps.onExplainFormula}.
 * @sisenseInternal
 */
export interface AiExplainRequest {
  expression: string;
  columns: FormulaColumn[];
  dataSource?: DataSource;
}

/**
 * A generated formula awaiting the user's accept/discard decision.
 */
export interface FormulaAiSuggestion {
  expression: string;
  explanation?: string;
  /** Client-validation note (e.g. "unknown column") — advisory; does not block accept. */
  warning?: string;
}

/**
 * Severity of a validation diagnostic.
 */
export type DiagnosticSeverity = 'error' | 'warning';

/**
 * A validation finding with character offsets into the formula text.
 */
export interface FormulaDiagnostic {
  from: number;
  to: number;
  severity: DiagnosticSeverity;
  message: string;
}

/**
 * The editable formula value (maps 1:1 to a sdk-data CalculatedMeasure).
 * @sisenseInternal
 */
export interface FormulaDraft {
  title: string;
  expression: string;
  /** Bracket-token-name → element (aliases / overrides not covered by `columns`). */
  context: Record<string, Attribute | Measure | Filter>;
  /** Embedded filters keyed by the column name they scope (P2). */
  columnFilters?: Record<string, Filter>;
  format?: string;
}

/**
 * Configuration for the editor's AI assistance. Each feature is switched independently, so a host
 * can offer natural-language generation without explanations, or neither.
 * @sisenseInternal
 */
export interface FormulaEditorAiConfig {
  /**
   * Determines whether "Generate" — describing a calculation in words and having the formula
   * written — is offered. Hides the prompt bar.
   *
   * If not specified, the default value is `true`.
   */
  generateFormula?: boolean;
  /**
   * Determines whether "Explain" — a plain-language reading of the current formula — is offered.
   * Hides the Explain control in the validation footer.
   *
   * If not specified, the default value is `true`.
   */
  explainFormula?: boolean;
}

/**
 * Formula editor configuration.
 * @sisenseInternal
 */
export interface FormulaEditorConfig {
  /**
   * Configuration for the AI assistance features.
   *
   * Each feature also needs a backend: a host-supplied callback, or the connected instance's LLM
   * gateway. Turning one on here does not make it appear without one.
   */
  ai?: FormulaEditorAiConfig;
}

/**
 * Distances in px from the viewport edges to the formula editor dialog's edges.
 * @sisenseInternal
 */
export interface FormulaEditorInset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * Size of the formula editor dialog. Both sizes have the same layout: `small` is a dialog of its
 * own size, `large` fills the viewport but for an inset.
 * @sisenseInternal
 */
export type FormulaEditorSize = 'small' | 'large';

/**
 * Size and position in px of the small formula editor dialog. Without `top` and `left` it is
 * centered.
 * @sisenseInternal
 */
export interface FormulaEditorBox {
  width: number;
  height: number;
  /** Distance from the viewport's top edge. */
  top?: number;
  /** Distance from the viewport's left edge. */
  left?: number;
}

/**
 * Props for the formula editor.
 * @sisenseInternal
 */
export interface FormulaEditorProps {
  /** Data source used to preview results (via `useExecuteQuery`) and fetch filter members. */
  dataSource?: DataSource;
  /** Columns available in the right panel and for autocomplete. */
  columns: FormulaColumn[];
  /** Initial formula expression (uncontrolled). */
  defaultExpression?: string;
  /** Initial title. */
  defaultTitle?: string;
  /** Initial embedded filters, keyed by column name (to round-trip a previously-edited formula). */
  defaultColumnFilters?: Record<string, Filter>;
  /**
   * Initial context entries for tokens NOT present in `columns` — such as measure references in a
   * preloaded/edited formula (`[Total Quantity]`), keyed by bracket-token name without brackets.
   * Seeds the editor so an existing formula round-trips: its referenced elements resolve (no
   * "unknown token" diagnostics) and its KPI preview computes. Base fields typically come from
   * `columns`; this covers everything else the expression references.
   */
  defaultContext?: Record<string, Attribute | Measure | Filter>;
  /**
   * Size the dialog opens at, when `size` is not set. Defaults to `small`.
   */
  defaultSize?: FormulaEditorSize;
  /**
   * Size of the dialog, for a host that controls it. The title bar's Expand / Collapse button asks
   * for the other size through `onSizeChange`; without that callback the button is hidden.
   * Switching only resizes the dialog: the formula, the open tab and anything typed stay.
   */
  size?: FormulaEditorSize;
  /** Called with the size asked for when the Expand / Collapse button is pressed. */
  onSizeChange?: (size: FormulaEditorSize) => void;
  /**
   * Size and position of the small dialog. Hosts use it to open the editor next to what opened it,
   * and keep it inside the viewport. The layout needs at least 680 px of width. Defaults to
   * 720 × 560, centered.
   */
  smallBox?: FormulaEditorBox;
  /**
   * Where the large dialog sits, as distances from the viewport edges: it stretches over the area
   * between them, so it resizes with the viewport. Hosts use it to keep parts of their page in
   * view, such as an app header. Defaults to 40 px from every edge.
   */
  inset?: FormulaEditorInset;
  /**
   * CSS color of the layer behind the dialog, which also takes the clicks outside it. Hosts pass
   * `transparent` to keep the page beside the dialog in full view. Defaults to a dimming scrim.
   */
  backdropColor?: string;
  /**
   * Text in the dialog's title bar. Hosts use it to name the task rather than the component — Fusion
   * shows "Edit Formula" when changing an existing formula and "Create New Formula" when authoring
   * one from the data picker. Defaults to `Edit formula`.
   */
  heading?: string;
  /**
   * Shows a back arrow in the title bar and calls this when it is pressed. Set it when the editor
   * was opened FROM somewhere the user should be able to return to — Fusion's data picker, which
   * stays open behind the dialog — so back returns there instead of discarding the whole flow.
   * Omitted (the default) renders no back arrow.
   */
  onBack?: () => void;
  /** Whether the modal is open. */
  open?: boolean;
  /**
   * Renders the dialog immediately in a loading state — same chrome, position and layout, with a
   * placeholder body — while the host still fetches what the editor needs (columns, shared
   * formulas). Without this the host has to withhold the whole dialog until its data lands, so the
   * click that opens the editor appears to do nothing for as long as those requests take.
   */
  loading?: boolean;
  /** Function catalog. Defaults to the built-in catalog. */
  catalog?: FunctionEntry[];
  /** Reusable/shared formulas listed in the right panel and insertable into the editor (P2). */
  savedFormulas?: SharedFormula[];
  /** Whether to render the results-preview panel. Defaults to true. */
  showResultsPreview?: boolean;
  /**
   * Whether to validate the formula against the Sisense server (`POST /api/datasources/{ds}/parse`),
   * in addition to the client-side checks — catches semantic errors (unknown functions, bad argument
   * types). Requires a connected instance; degrades silently when offline. Defaults to true.
   */
  serverValidation?: boolean;
  /**
   * What the formula produces: a `measure` (default) or a `calculatedDimension` — a formula that
   * yields a grouping/attribute rather than an aggregated number. Calculated dimensions offer an
   * attribute-oriented function set (text + logical, not aggregations), validate via
   * `POST …/calculated-dimension/parse`, and hide the scalar KPI preview.
   */
  outputType?: 'measure' | 'calculatedDimension';
  /**
   * Configuration for the editor's optional features — currently its AI assistance.
   *
   * ```ts
   * // a formula editor with no AI at all
   * config={{ ai: { generateFormula: false, explainFormula: false } }}
   * ```
   */
  config?: FormulaEditorConfig;
  /**
   * Enables the AI prompt bar (natural-language → formula, plus "explain"). Defaults to true.
   *
   * @deprecated Use `config.ai` instead, which switches generation and explanation independently.
   * Setting this to `false` still turns both off.
   */
  enableAi?: boolean;
  /**
   * Host-supplied AI backend for formula generation. When provided, it is used instead of the built-in
   * gateway call — the intended production path (such as wrapping a `@sisense/sdk-ai-core` engine).
   * Should resolve to the generated formula, or reject on failure. Receives an `AbortSignal`.
   */
  onRequestAiFormula?: (
    request: AiFormulaRequest,
    signal?: AbortSignal,
  ) => Promise<AiFormulaResult>;
  /** Host-supplied backend for the "explain this formula" action (see `onRequestAiFormula`). */
  onExplainFormula?: (request: AiExplainRequest, signal?: AbortSignal) => Promise<string>;
  /** Called on every change with the current draft. */
  onChange?: (draft: FormulaDraft) => void;
  /** Called when the user submits a valid formula. */
  onSubmit?: (measure: CalculatedMeasure, draft: FormulaDraft) => void;
  /**
   * Persists a NEW shared formula, with the details collected by the save dialog. Supplying it is
   * what puts "Save to shared formulas" to work; reject to show the reason in the dialog and keep
   * the user's input.
   */
  onSaveSharedFormula?: (details: SharedFormulaDetails) => void | Promise<void>;
  /**
   * Persists an edit to an existing shared formula. Supplying it also enables the Edit action on
   * the Shared Formulas list; omit to keep that list read-only.
   */
  onUpdateSharedFormula?: (oid: string, details: SharedFormulaDetails) => void | Promise<void>;
  /**
   * Permanently removes a shared formula. Supplying it enables the Delete action on the Shared
   * Formulas list (the editor confirms with the user first); omit to hide it.
   */
  onDeleteSharedFormula?: (formula: SharedFormula) => void | Promise<void>;
  /** Called when the user cancels (mainly in modal mode). */
  onCancel?: () => void;
}
