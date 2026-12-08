import type {
  Attribute,
  CalculatedMeasure,
  DataSource,
  DataSourceInfo,
  Filter,
  Measure,
} from '@sisense/sdk-data';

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
  /**
   * The parameters as a call writes them, each named for what goes there: a field in square
   * brackets, as in a formula (`([numeric field])`); a text value in quotes (`"R expression"`); a
   * call the form needs, as written (`(MAX([date field]))`); anything else by name (`aggregation`,
   * `decimal places`); a last `…` for any number more. An argument that can be left out is marked
   * nowhere here: the description says so.
   */
  params: string;
  /** What this form does, when the forms differ enough to need saying. */
  description?: string;
  /**
   * A formula that calls this form, when the function's own example calls another: `MIN([Date])`
   * for the earliest date.
   */
  example?: string;
}

/**
 * A formula function known to the editor (catalog entry).
 * @sisenseInternal
 */
export interface FunctionEntry {
  /** The keyword you type, and what a click inserts — `AVG`, `DUPCOUNT`, `SQRT`. */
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
   * Whether Fusion offers the function on a Live model: `false` never, `'newTranslation'` only when
   * the deployment translates queries with the new translator. Absent means it does.
   */
  live?: boolean | 'newTranslation';
  /**
   * Availability in calculated-dimension mode: `yes` also, `only` exclusively. Absent means the
   * function is measure-only.
   */
  calculatedDimension?: 'yes' | 'only';
  /**
   * What the entry says instead in calculated-dimension mode, where the function works on each row:
   * `ABS` takes a numeric field there, not an aggregation.
   */
  calculatedDimensionOverride?: Partial<
    Pick<FunctionEntry, 'signatures' | 'description' | 'example' | 'insertAsIs'>
  >;
  /** A click inserts the keyword and a space instead of `name()`, as `CASE` needs. */
  insertAsIs?: boolean;
  /**
   * Meaningful only inside a scope — `NEXT`, `PREV`, `NOW`, `ALL` — so its card shows the call in
   * one: `(aggregation, NEXT([date field], number of periods))`.
   */
  scopeOnly?: boolean;
}

/** A form as the catalogue holds it: the call and its example, without the description. */
export type FunctionFormDefinition = Omit<FunctionSignature, 'description'>;

/**
 * A function as the catalogue holds it: the keyword, the forms, the examples and the flags, which
 * are the formula, without the texts a person reads. Those are in the translation files under
 * `formulaEditor.functions.<keyword>`, English included; the editor reads them in the user's
 * language into a {@link FunctionEntry}.
 */
export type FunctionDefinition = Omit<
  FunctionEntry,
  'displayName' | 'description' | 'note' | 'signatures' | 'calculatedDimensionOverride'
> & {
  signatures: FunctionFormDefinition[];
  /** The forms and example of calculated-dimension mode, where they differ. */
  calculatedDimensionOverride?: {
    signatures?: FunctionFormDefinition[];
    example?: string;
    insertAsIs?: boolean;
  };
};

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
  /**
   * Server id. Present for formulas loaded from an instance, and what makes a formula editable and
   * deletable — an entry without one has never been saved.
   */
  oid?: string;
  /**
   * What the instance stores it as. The editor lists a formula only where it can be used, as
   * Fusion's list does: `measure` in a measure, `calculated_dimension` (or `dimension`, a column
   * saved as a formula) in a calculated dimension. Formulas saved before instances recorded it have
   * none, and count as measures.
   */
  kind?: 'measure' | 'dimension' | 'calculated_dimension';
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
   *
   * An update without it — Edit details — changes only the name, description and AI context, and
   * leaves the stored definition as it is.
   */
  measure?: CalculatedMeasure;
  /**
   * What the formula is, as the editor's `outputType`; the editor sets it when it saves a new shared
   * formula. A calculated dimension is created with `type: 'calculated_dimension'`, so the instance
   * stores it as one and the editor lists it among them; left out, the instance stores a measure.
   */
  outputType?: 'measure' | 'calculatedDimension';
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
  /**
   * The type the server reads the formula as (`numeric`, `text`, `datetime`), from its check of the
   * formula as submitted, for the host to store as the item's type. Only on the draft `onSubmit`
   * receives, and only when the server was asked and named a type.
   */
  dataType?: string;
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
  /**
   * Whether to offer shared formulas: the Formulas tab, their suggestions, Save as shared, Manage
   * and Used in.
   *
   * By default the connected instance's Shared Formulas setting decides. `false` turns shared
   * formulas off where the instance has them on; `true` cannot turn them on where the instance has
   * them off. With shared formulas off, references a formula already holds are kept as they are,
   * and the shared formula dialogs say so and offer only Close.
   */
  sharedFormulas?: boolean;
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
   * `columns`; this covers everything else the expression references. A filter kept as the entry
   * of a token no call aggregates (the filter of a measured value), or as a measured value's filter
   * on one token's own aggregation, comes in as that token's filter, the way `defaultColumnFilters`
   * holds one.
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
   * Text in the dialog's title bar. Hosts use it to name the task rather than the component — for
   * example "Create new formula" when authoring one from a data picker. Defaults to `Edit formula`
   * when `defaultExpression` holds a formula, else `Formula`.
   */
  heading?: string;
  /**
   * Shows a back arrow in the title bar and calls this when it is pressed. Set it when the editor
   * was opened FROM somewhere the user should be able to return to — Fusion's data picker, which
   * stays open behind the dialog — so back returns there instead of discarding the whole flow.
   * Omitted (the default) renders no back arrow. `Escape` at the editor's own level calls it too,
   * as it goes one level up everywhere else.
   */
  onBack?: () => void;
  /**
   * Where the editor was opened from: the popup `onBack` returns to, by the name the user saw it
   * under — Fusion's *Add Filter* or *Add a Field*. It leads the title bar's path at every level
   * (`← Add Filter › Create new formula`) and names Back's target; pressing it is `onBack`. Ignored
   * without `onBack`.
   */
  origin?: string;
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
  /**
   * Reusable/shared formulas listed in the right panel and insertable into the editor (P2). Only
   * those of the editor's own kind are listed (see `SharedFormula.kind`): a formula with no `kind`
   * counts as a measure, so a calculated dimension lists none of them.
   */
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
   * `POST …/calculated-dimension/parse`, and hide the scalar KPI preview. The measure a calculated
   * dimension leaves the editor as (`onSubmit`, shared formula saves) carries each date in its
   * context as the formula reads it: the raw column (`table`/`column`, no `level`).
   */
  outputType?: 'measure' | 'calculatedDimension';
  /**
   * Configuration for the editor's optional features: its AI assistance and its shared formulas.
   *
   * ```ts
   * // a formula editor with no AI at all
   * config={{ ai: { generateFormula: false, explainFormula: false } }}
   * // and one with no shared formulas, whatever the instance's setting
   * config={{ sharedFormulas: false }}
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
  /**
   * Called on every change with the current draft: the user's own formula. Not called while Edit
   * formula works on a shared formula; it is called again with the user's formula when that ends.
   */
  onChange?: (draft: FormulaDraft) => void;
  /**
   * Called when the user submits a valid formula. With server validation on, OK waits for the
   * server's check, and the draft carries the type the server read the formula as (`dataType`).
   */
  onSubmit?: (measure: CalculatedMeasure, draft: FormulaDraft) => void;
  /**
   * Persists a NEW shared formula: the one Save as shared collects details for, or a copy Manage's
   * Duplicate makes under the name `Copy of <name>`. Supplying it is what puts both to work; reject
   * to show the reason and keep the user's input. Resolve with the new formula's server id (`oid`)
   * and Save as shared puts the shared formula in place of the formula it was saved from, as a
   * token: the formula uses it from then on, as with Fusion's own editor, and Undo takes it back.
   */
  onSaveSharedFormula?: (
    details: SharedFormulaDetails,
  ) => void | Promise<void | Pick<SharedFormula, 'oid'>>;
  /**
   * Persists an edit to an existing shared formula: a new definition from Edit shared formula, with
   * `details.measure`, or new details from Edit details, without it. Supplying it enables both
   * pencils in Manage; omit to keep Manage read-only.
   */
  onUpdateSharedFormula?: (oid: string, details: SharedFormulaDetails) => void | Promise<void>;
  /**
   * Permanently removes a shared formula. Supplying it enables Delete formula in Manage (the editor
   * confirms with the user first); omit to hide it.
   */
  onDeleteSharedFormula?: (formula: SharedFormula) => void | Promise<void>;
  /** Called when the user cancels (mainly in modal mode). */
  onCancel?: () => void;
}

/**
 * What a user may do with one shared formula: `view` reads it; `edit` also changes its formula and
 * details, and deletes it.
 * @sisenseInternal
 */
export type SharedFormulaAccess = 'view' | 'edit';

/**
 * Props for the shared formula Delete dialog: the confirmation before one shared formula is deleted.
 * @sisenseInternal
 */
export interface SharedFormulaDeleteDialogProps {
  /** The shared formula to delete: its server id, and the name the confirmation shows. */
  formula: { oid: string; name: string };
  /**
   * Deletes the formula once the user has confirmed. While it runs, the dialog reads Deleting… and
   * nothing closes it. Resolve to close it; reject to show the reason in it, with Delete to try
   * again. A rejection from a Compose SDK request shows the server's own reason.
   */
  onDelete: (formula: { oid: string; name: string }) => void | Promise<void>;
  /** Closes the dialog: Cancel, ×, Escape, a press on the grey, and once `onDelete` resolves. */
  onClose: () => void;
}

/**
 * Props for the shared formula Manage dialog: one shared formula, opened on its overview.
 * @sisenseInternal
 */
export interface SharedFormulaManageDialogProps {
  /**
   * The shared formula to open, as the host lists it — the one `useSharedFormulas` returns. The
   * dialog loads the data source's shared formulas itself and shows its list's copy of this one,
   * reloaded after each save, so a save shows without passing the formula again.
   */
  formula: SharedFormula;
  /** Its data source: the preview, the columns and the validation run against it. */
  dataSource: DataSource;
  /**
   * What the user may do. `view` shows the overview alone, with no footer. `edit` adds the pencils
   * for Edit shared formula and Edit details, and the footer: Delete formula, Duplicate (with
   * `onCreate`) and Edit, which goes through the formula, then its details.
   */
  access: SharedFormulaAccess;
  /**
   * Closes the dialog: × and Escape on the overview, once a delete has gone through, and once a
   * Duplicate's copy is saved.
   */
  onClose: () => void;
  /**
   * Saves an edit: a new definition from Edit shared formula, with `details.measure`, or new details from
   * Edit details, without it. Needed for `edit`; reject to show the reason above the footer and keep
   * the edit open.
   */
  onUpdate?: (oid: string, details: SharedFormulaDetails) => void | Promise<void>;
  /**
   * Deletes the formula once the user has confirmed; the dialog closes when it resolves. Needed for
   * `edit`; reject to show the reason in the confirmation.
   */
  onDelete?: (formula: SharedFormula) => void | Promise<void>;
  /**
   * Saves a copy of the formula as a new shared one, under `Copy of <name>`, when the user presses
   * Duplicate. Supplying it adds Duplicate to the footer for `edit`; the dialog closes when it
   * resolves, and a rejection shows its reason above the footer.
   */
  onCreate?: (details: SharedFormulaDetails) => void | Promise<void>;
  /**
   * The size it opens at. `large` (the default) fills the viewport to `inset`; `small` is the
   * editor's compact box, with the Details panel narrowed to fit. It has no size button unless
   * `onSizeChange` is passed.
   */
  size?: FormulaEditorSize;
  /**
   * Shows the title bar's Expand / Collapse button and is called with the size it asks for; a host
   * that passes `size` passes that size back, and without `size` the dialog switches by itself.
   * Without this callback the dialog keeps the size it opened at.
   */
  onSizeChange?: (size: FormulaEditorSize) => void;
  /** Function catalog. Defaults to the built-in catalog. */
  catalog?: FunctionEntry[];
  /** The dialog's distances from the viewport's edges. Defaults to 40 px on every side. */
  inset?: FormulaEditorInset;
  /** Color of the backdrop behind the dialog. */
  backdropColor?: string;
  /**
   * Feature toggles, as for the formula editor: AI generation and explanation in Edit formula, and
   * shared formulas, which `sharedFormulas: false` turns off here too.
   */
  config?: FormulaEditorConfig;
  /** Host-supplied backend for "Explain" in Edit shared formula (see `FormulaEditorProps.onExplainFormula`). */
  onExplainFormula?: FormulaEditorProps['onExplainFormula'];
  /** Host-supplied backend for AI generation in Edit shared formula (see `FormulaEditorProps.onRequestAiFormula`). */
  onRequestAiFormula?: FormulaEditorProps['onRequestAiFormula'];
}

/**
 * A new shared formula, as `SharedFormulaCreateDialog` hands it to the host on Save: the details
 * from its Details step, the data source it was built on and what it is.
 * @sisenseInternal
 */
export interface SharedFormulaCreateDetails extends SharedFormulaDetails {
  /** The data source picked on Create formula; the formula is scoped to it. */
  dataSource: DataSourceInfo;
  /**
   * The type picked on Create formula. A `calculatedDimension` is stored with
   * `type: 'calculated_dimension'`; a `measure` without a type.
   */
  outputType: 'measure' | 'calculatedDimension';
}

/**
 * Props for the dialog that creates a shared formula from a host page that lists them.
 * @sisenseInternal
 */
export interface SharedFormulaCreateDialogProps {
  /**
   * The data sources the user may build on. Loaded from the instance — the ones shared with the
   * user to read or edit — when left out.
   */
  dataSources?: DataSourceInfo[];
  /**
   * Picked when the dialog opens — the page's filter when it holds exactly one data source. One the
   * list does not have, once it loads, is no pick.
   */
  defaultDataSource?: DataSourceInfo;
  /** The type picked when the dialog opens — the page's filter's, likewise. Defaults to `measure`. */
  defaultType?: 'measure' | 'calculatedDimension';
  /**
   * Saves the new formula on Save. The dialog closes when it resolves. A rejection keeps the save
   * step open and says why above its footer — under Name when it carries `status: 409`, the API's
   * answer for a name another formula of the data source has. What it resolves with is not read,
   * so `useSharedFormulas`' `create` can be passed as it is.
   */
  onCreate: (details: SharedFormulaCreateDetails) => Promise<void | Pick<SharedFormula, 'oid'>>;
  /** Closes the dialog: × at any level, Cancel and `Escape` on Create formula, and after a save. */
  onClose: () => void;
  /** Function catalog. Defaults to the built-in catalog. */
  catalog?: FunctionEntry[];
  /** The dialog's distances from the viewport's edges. Defaults to 40 px on every side. */
  inset?: FormulaEditorInset;
  /** Color of the backdrop behind the dialog. */
  backdropColor?: string;
  /**
   * Feature toggles, as for the formula editor: AI generation and explanation, and shared formulas,
   * which `sharedFormulas: false` turns off here too.
   */
  config?: FormulaEditorConfig;
  /** Host-supplied backend for "Explain" (see `FormulaEditorProps.onExplainFormula`). */
  onExplainFormula?: FormulaEditorProps['onExplainFormula'];
  /** Host-supplied backend for AI generation (see `FormulaEditorProps.onRequestAiFormula`). */
  onRequestAiFormula?: FormulaEditorProps['onRequestAiFormula'];
}
