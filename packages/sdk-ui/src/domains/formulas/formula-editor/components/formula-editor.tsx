import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { unstable_batchedUpdates } from 'react-dom';

import styled from '@emotion/styled';
import type { TFunction } from '@sisense/sdk-common';
import {
  type Attribute,
  type CalculatedMeasure,
  type Filter,
  filterFactory,
  getDataSourceName,
  isIncludeAllMembersFilter,
  type Measure,
  measureFactory,
} from '@sisense/sdk-data';

import type { RankingMeasureRequest } from '@/domains/filters/components/filter-editor-popover/types';
import { toReadableFilterValue } from '@/domains/visualizations/core/query-definition/filter-to-readable-label';
import { nameAsWritten } from '@/domains/visualizations/core/query-definition/format-chip-label';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { type PopperFrame, PopperFrameContext } from '@/shared/components/popper';

import { FRAME_EDGE } from '../core/anchor-position';
import { validateFormula } from '../core/client-validation';
import {
  type AggregationOption,
  ALL_ITEMS,
  defaultAggregationFor,
  withMergedFlag,
} from '../core/column-aggregations';
import { failureMessage } from '../core/failure-message';
import {
  buildContext,
  draftToAttribute,
  draftToMeasure,
  extractTokenNames,
  liftFieldScopedFilters,
  withRawColumns,
  withTokenNames,
} from '../core/formula-draft';
import { fieldTokens } from '../core/formula-highlight';
import {
  asTokenName,
  bindToken,
  canFilterToken,
  definitionOf,
  describeElement,
  detachToken,
  isSharedFormulaElement,
  optionFromElement,
  renameTokens,
  uniqueName,
} from '../core/formula-token';
import { describeReach } from '../core/formula-usage';
import { defaultFunctionCatalog, filterCatalogForOutputType } from '../core/function-catalog';
import { englishCatalog, resolveCatalog } from '../core/function-catalog-translation';
import { copyName, isNameConflict, NameTakenError, nameTakenMessage } from '../core/name-taken';
import {
  referenceSharedFormula,
  referenceSharedFormulas,
  refersToSharedFormula,
  type SavedSharedFormula,
  sharedFormulaOidOf,
  sharedFormulaOutputType,
  withoutSharedFormula,
  withSavedSharedFormula,
} from '../core/shared-formula-reference';
import { type CodeEditorHandle } from '../engine/code-editor';
import type { FormulaSuggestions } from '../engine/codemirror/autocomplete';
import { useDialogKeys } from '../hooks/use-dialog-keys';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { useFormulaAiController } from '../hooks/use-formula-ai-controller';
import { useFormulaPermissions } from '../hooks/use-formula-permissions';
import { useFormulaUsage } from '../hooks/use-formula-usage';
import { HOVER_OPEN_DELAY, useHoverIntent } from '../hooks/use-hover-intent';
import { boundsOf, type PopupFrame, PopupFrameContext } from '../hooks/use-popup-frame';
import { usePreviewSettled } from '../hooks/use-preview-settled';
import { useServerValidation } from '../hooks/use-server-validation';
import { useSharedFormulasEnabled } from '../hooks/use-shared-formulas-enabled';
import { useFormulaEditorThemeVars } from '../theme-vars';
import { tokens as T } from '../tokens';
import type {
  FormulaColumn,
  FormulaDraft,
  FormulaEditorBox,
  FormulaEditorInset,
  FormulaEditorProps,
  FormulaEditorSize,
  FunctionEntry,
  SharedFormula,
  SharedFormulaDetails,
} from '../types';
import { AiPromptBar } from './ai-prompt-bar';
import { CatalogSidePanel, DEFAULT_PANEL_TAB, type PanelTab } from './catalog-views';
import { spin } from './common-styles';
import { FieldChipPopover } from './field-chip-popover';
import { FilterStep } from './filter-step';
import { ReachNote, SaveError } from './flow-footer';
import { FormulaCard } from './formula-card';
import { ChevronLeftIcon, CloseIcon, CollapseIcon, ExpandIcon, SaveIcon } from './icons';
import { PreviewSplitter } from './preview-splitter';
import { RankedByStep } from './ranked-by-step';
import { ResultsPreview } from './results-preview';
import { SharedFormulaManage } from './shared-formula-manage';
import { DELETE_FAILED, DeleteDialog } from './shared-formula-popovers';
import { NAME_MAX, SharedFormulaStep, type SharedFormulaStepDraft } from './shared-formula-step';
import { SharedFormulaTooltip } from './shared-formula-tooltip';
import { ViewRoot } from './step-styles';
import { type FlowStep, type TitleCrumb, TitlePath } from './title-path';

type ChipTarget = { name: string; element: HTMLElement; from: number };
type ContextEntry = Attribute | Measure | Filter;

/** What the editor holds of a formula while another stands in for it. */
interface DraftState {
  expression: string;
  columnFilters: Record<string, Filter>;
  aliasColumns: Record<string, FormulaColumn>;
  externalContext: Record<string, ContextEntry>;
}

/** Edit shared formula: the editor is on ONE shared formula, opened from Manage. */
interface EditSession {
  formula: SharedFormula;
  /**
   * Whether the session is the first step of the Edit wizard (from Manage's Edit button): Next goes
   * on to the details, and one Save writes both. Otherwise it is Edit shared formula alone, from the
   * formula's pencil, and Save writes the definition.
   */
  wizard: boolean;
  /** The user's own formula and rail tab, given back when the session ends. */
  draft: DraftState & { railTab: PanelTab };
}

// Dictionary keys, here and in the `*_STEP` / `*_CRUMB` constants: the text is `t(KEY)`.

const BACK = 'formulaEditor.common.back';
const CANCEL = 'formulaEditor.common.cancel';
const NEXT = 'formulaEditor.common.next';

/** The title of the formula step of an edit flow, and its crumb in the steps after. */
const EDIT_FORMULA = 'formulaEditor.editor.levels.editFormula';
/** A shared formula's details, edited: Details while one is created. */
const EDIT_DETAILS = 'formulaEditor.editor.levels.editDetails';

/** Why a save failed, when the host gave no reason of its own. */
const SAVE_FAILED = 'formulaEditor.editor.errors.saveFailed';

/** The shared formulas list when there is none to offer; one array, so memos keep their inputs. */
const NO_SHARED_FORMULAS: SharedFormula[] = [];

/**
 * Whether two context entries read the same thing: one object, or the same JAQL.
 *
 * @param a - An entry.
 * @param b - Another entry.
 * @returns `true` when either may stand for the other.
 */
function sameEntry(a: ContextEntry, b: ContextEntry): boolean {
  return a === b || JSON.stringify(a.jaql(true)) === JSON.stringify(b.jaql(true));
}

/**
 * Which shared formula a Duplicate is for: its id, or its name before it has one.
 *
 * @param formula - The formula Manage shows.
 * @returns The key its busy state is kept under.
 */
const duplicateKey = (formula: SharedFormula): string => formula.oid ?? formula.name;

/** What every borderless icon button in the title bar washes to under the pointer. */
const BUTTON_HOVER_TINT = T.hover;

/**
 * How many whole tokens read `name`, not counting a name inside another token's: `[Sales [EU]]`
 * holds no `EU` token.
 *
 * @param expr - The formula text.
 * @param name - The token name.
 * @returns The number of closed tokens named `name`.
 */
const countToken = (expr: string, name: string): number =>
  fieldTokens(expr).filter((token) => token.closed && token.name === name).length;

/**
 * Whether two entries are the same shared formula: by server id when both have one, else by name.
 *
 * @param a - One entry.
 * @param b - The other entry.
 * @returns Whether both stand for the same shared formula.
 */
export const sameSharedFormula = (a: SharedFormula, b: SharedFormula): boolean =>
  a.oid !== undefined && b.oid !== undefined ? a.oid === b.oid : a.name === b.name;

/**
 * Whether two entries read the same column the same way — the test for whether a token may keep a
 * name another entry already holds. A host column carries no `originalName` and no aggregation, so
 * both fall back: dropping `Total Cost` to *All items* lands on the plain `Cost` the list offers,
 * rather than on a suffixed `Cost 1` beside it.
 *
 * @param a - The entry already registered under the name.
 * @param b - The entry asking for the name.
 * @returns Whether both read the same source column of the same table, under the same aggregation
 *   and level.
 */
function readsTheSame(a: FormulaColumn, b: FormulaColumn): boolean {
  return (
    (a.originalName ?? a.name) === (b.originalName ?? b.name) &&
    a.table === b.table &&
    (a.aggregation?.fn ?? null) === (b.aggregation?.fn ?? null) &&
    a.aggregation?.level === b.aggregation?.level
  );
}

/**
 * Re-keys a calculated measure's context for the editor. A measure keys its context by the
 * BRACKETED token (`'[Total Revenue]'`); the editor keys by the bare name, which is what
 * `extractTokenNames` yields. Adopting one without this leaves every token in it unresolved — the
 * formula opens reporting columns it cannot recognise.
 *
 * @param context - The measure's context, keyed by bracketed token; `undefined` reads as empty.
 * @returns A new context holding the same entries, keyed by bare token name.
 */
function unbracketContext(
  context: Record<string, ContextEntry> | undefined,
): Record<string, ContextEntry> {
  const out: Record<string, ContextEntry> = {};
  for (const [key, element] of Object.entries(context ?? {})) {
    out[key.startsWith('[') && key.endsWith(']') ? key.slice(1, -1) : key] = element;
  }
  return out;
}

/**
 * Drops any filter held under either name — what a change of aggregation does to one.
 *
 * @param filters - The token filters, keyed by token name.
 * @param names - The token names whose filters are dropped.
 * @returns The same object when none of the names holds a filter, otherwise a copy without them.
 */
function clearFilterKeys(
  filters: Record<string, Filter>,
  ...names: string[]
): Record<string, Filter> {
  if (!names.some((name) => filters[name])) return filters;
  const next = { ...filters };
  for (const name of names) delete next[name];
  return next;
}

/**
 * A shared formula as Edit shared formula opens it — and as Manage shows it, read only. Its own context
 * resolves its tokens; the user's aliases belong to the user's formula, not to it. Its token filters
 * come back as filters on its tokens.
 *
 * @param formula - The shared formula.
 * @param columnNames - The host's columns, whose names a renamed token keeps clear of.
 * @returns Its draft: the formula with its token filters lifted, its filters and its context.
 */
function sharedFormulaDraft(formula: SharedFormula, columnNames: readonly string[]): DraftState {
  // A name a token cannot hold as it is is renamed as the user's own formula's are on the way in,
  // before the filters lift off whole tokens.
  const named = withTokenNames(
    formula.expression,
    unbracketContext(formula.measure?.context),
    {},
    columnNames,
  );
  const own = liftFieldScopedFilters(named.expression, named.context);
  return {
    expression: own.expression,
    columnFilters: own.columnFilters,
    aliasColumns: {},
    externalContext: own.context,
  };
}

/**
 * The user's renamed tokens, their elements read through a change to a shared formula they use
 * (see `withSavedSharedFormula`, `withoutSharedFormula`). They keep the names the user gave them.
 *
 * @param aliases - The renamed tokens, by name.
 * @param update - The change, given the tokens' elements by name.
 * @returns The renamed tokens; the same object when the change leaves them as they are.
 */
function aliasesThrough(
  aliases: Record<string, FormulaColumn>,
  update: (
    elements: Record<string, FormulaColumn['element']>,
  ) => Record<string, FormulaColumn['element'] | CalculatedMeasure>,
): Record<string, FormulaColumn> {
  const elements = update(
    Object.fromEntries(Object.entries(aliases).map(([name, column]) => [name, column.element])),
  );
  if (Object.entries(elements).every(([name, element]) => element === aliases[name].element)) {
    return aliases;
  }
  return Object.fromEntries(
    Object.entries(aliases).map(([name, column]) => [name, { ...column, element: elements[name] }]),
  );
}

/**
 * The user's formula once a shared formula it uses is saved, as Fusion's own editor updates the
 * formula it returns to: the formula's tokens read its new definition, name and description, and the
 * token under its old name takes the new one, all through the text. A token the user named keeps
 * that name.
 *
 * @param draft - The user's formula.
 * @param formula - The shared formula as it was before the save.
 * @param saved - The shared formula as the save left it.
 * @param columnNames - The data source's columns, whose names a token's new name keeps clear of.
 * @returns The formula; the parts the save does not change are the same objects.
 */
function draftWithSavedFormula(
  draft: DraftState,
  formula: SharedFormula,
  saved: SavedSharedFormula,
  columnNames: readonly string[],
): DraftState {
  const externalContext = withSavedSharedFormula(draft.externalContext, formula, saved);
  const aliasColumns = aliasesThrough(draft.aliasColumns, (elements) =>
    withSavedSharedFormula(elements, formula, saved),
  );
  const from = asTokenName(formula.name);
  const token = draft.externalContext[from];
  if (
    asTokenName(saved.name) === from ||
    token === undefined ||
    !refersToSharedFormula(token, formula)
  ) {
    return { ...draft, externalContext, aliasColumns };
  }
  const { [from]: renamed, ...others } = externalContext;
  // As a shared formula goes in: a name another token or column holds takes a number.
  const to = uniqueName(
    asTokenName(saved.name),
    new Set([...columnNames, ...Object.keys(aliasColumns), ...Object.keys(others)]),
  );
  return {
    ...draft,
    expression: renameTokens(draft.expression, new Map([[from, to]])),
    externalContext: { ...others, [to]: renamed },
    aliasColumns,
  };
}

type DraftTokens = Pick<DraftState, 'expression' | 'externalContext' | 'aliasColumns'>;

/**
 * Detach: the shared-formula token at `from` replaced by its definition, whose own context comes
 * with it (see `detachToken`).
 *
 * @param draft - The user's formula.
 * @param from - Offset of the token's opening bracket within the formula.
 * @param name - The token's name, without the brackets.
 * @param columnByName - Every column and token the formula can read, by name.
 * @returns The formula once the token is detached; the same formula when the token is no shared
 *   formula.
 */
function detachSharedToken(
  draft: DraftTokens,
  from: number,
  name: string,
  columnByName: ReadonlyMap<string, FormulaColumn>,
): DraftTokens {
  const column = columnByName.get(name);
  const definition = definitionOf(column);
  if (!definition) return draft;
  const inner = unbracketContext(
    (column?.element as { context?: Record<string, ContextEntry> }).context,
  );
  // A name the formula reads through a column, not its context, is that column's, and so is one a
  // rename still holds after its token went: the draft reads such a name from that column, so an
  // inner token of that name that reads something else takes a free name.
  const read = new Set(extractTokenNames(draft.expression));
  const detached = detachToken<ContextEntry>(
    draft.expression,
    from,
    name,
    definition,
    draft.externalContext,
    inner,
    {
      same: sameEntry,
      taken: columnByName.keys(),
      resolve: (other) =>
        read.has(other) ? columnByName.get(other)?.element : draft.aliasColumns[other]?.element,
    },
  );
  return { ...draft, expression: detached.expression, externalContext: detached.context };
}

/**
 * The user's formula once a shared formula it uses is deleted, as the instance detaches it from the
 * formulas it saved: each token of it reads its definition in place, as Detach leaves it, and no
 * element refers to it any more — wherever a reference to it is left, a copy of its definition is.
 *
 * @param draft - The user's formula.
 * @param oid - The deleted shared formula's server id.
 * @param columnByName - Every column and token the formula can read, by name.
 * @returns The formula; the same objects when it does not use the deleted formula.
 */
function draftWithoutFormula(
  draft: DraftTokens,
  oid: string,
  columnByName: ReadonlyMap<string, FormulaColumn>,
): DraftTokens {
  const detached = fieldTokens(draft.expression)
    .filter(
      ({ name, closed }) => closed && sharedFormulaOidOf(columnByName.get(name)?.element) === oid,
    )
    // From the last token back, so each detach leaves the offsets before it as they were.
    .reverse()
    .reduce((next, token) => detachSharedToken(next, token.from, token.name, columnByName), draft);
  return {
    expression: detached.expression,
    externalContext: withoutSharedFormula(detached.externalContext, oid),
    aliasColumns: aliasesThrough(detached.aliasColumns, (elements) =>
      withoutSharedFormula(elements, oid),
    ),
  };
}

/**
 * The formula as every exit reads it once shared formulas were deleted while the editor is open —
 * the preview, the server check, the host's draft and Apply: nothing in it refers to them, neither
 * a token nor what a token filter ranks by, also a filter applied from a step opened before the
 * delete.
 *
 * @param draft - The formula.
 * @param oids - The deleted shared formulas' server ids.
 * @returns The formula; the same object when nothing was deleted.
 */
function draftWithoutDeleted(draft: FormulaDraft, oids: ReadonlySet<string>): FormulaDraft {
  let next = draft;
  for (const oid of oids) {
    next = {
      ...next,
      context: withoutSharedFormula(next.context, oid),
      columnFilters: next.columnFilters && withoutSharedFormula(next.columnFilters, oid),
    };
  }
  return next;
}

/**
 * Every column and token a formula can read, by name, as a level reads its own: the host's columns,
 * then the tokens the user renamed, then the formula's context.
 *
 * @param hostColumns - The host's columns.
 * @param draft - The formula.
 * @returns The columns by name.
 */
function columnsByName(
  hostColumns: readonly FormulaColumn[],
  draft: Pick<DraftState, 'externalContext' | 'aliasColumns'>,
): Map<string, FormulaColumn> {
  return new Map(
    [
      ...hostColumns,
      ...Object.values(draft.aliasColumns),
      ...contextColumns(draft.externalContext, hostColumns),
    ].map((column) => [column.name, column] as const),
  );
}

/**
 * A formula a ranking ranks by, as the editor opens it again: its token filters lifted back onto
 * its tokens, its context keyed by token name.
 *
 * @param measure - The formula.
 * @returns The editor's defaults for it.
 */
function measureDefaults(
  measure: CalculatedMeasure,
): Pick<FormulaEditorProps, 'defaultExpression' | 'defaultContext' | 'defaultColumnFilters'> {
  const own = liftFieldScopedFilters(measure.expression, unbracketContext(measure.context));
  return {
    defaultExpression: own.expression,
    defaultContext: own.context,
    defaultColumnFilters: own.columnFilters,
  };
}

/**
 * The columns behind a loaded formula's tokens, read off its context entries.
 *
 * @param context - The formula's context, keyed by bare token name.
 * @param hostColumns - The host's columns, which name each source column as the list shows it.
 * @returns One column per entry.
 */
function contextColumns(
  context: Record<string, ContextEntry>,
  hostColumns: readonly FormulaColumn[],
): FormulaColumn[] {
  return Object.entries(context).map(([name, element]) => {
    // A loaded formula arrives as `[Total Cost]` plus its context entry. Read the source column
    // and the aggregation back off that entry, so the token behaves like one inserted here.
    const source = describeElement(element, hostColumns);
    return {
      name,
      type: columnTypeFromElement(source.sourceElement ?? element),
      element: element as FormulaColumn['element'],
      aggregation: optionFromElement(element),
      sharedFormula: isSharedFormulaElement(element),
      ...source,
    };
  });
}

/**
 * What a shared formula goes in as under a token: a reference to the saved formula, so the instance
 * knows this formula uses it, or the definition itself for one with no id. The definition keeps the
 * formula's own name, whatever its token reads: that name finds a formula with no id behind its
 * token again (`refersToSharedFormula`).
 *
 * @param formula - The shared formula.
 * @param columns - The columns its definition reads, for a formula that comes without a measure.
 * @returns The token's context entry.
 */
function sharedFormulaEntry(formula: SharedFormula, columns: FormulaColumn[]): ContextEntry {
  const definition =
    formula.measure ??
    measureFactory.customFormula(
      formula.name,
      formula.expression,
      buildContext(formula.expression, columns),
    );
  return formula.oid ? referenceSharedFormula(definition, formula.oid) : definition;
}

/**
 * Follows a token's filter when the token is renamed or rebound. The filter belongs to the token,
 * so it only moves when this was the last occurrence of the old name — otherwise the other
 * occurrences still answer to it.
 *
 * @param filters - The token filters, keyed by token name.
 * @param from - The token's name before the rename or rebind.
 * @param to - The token's name after it.
 * @param expression - The formula before the change, in which the occurrences of `from` are
 *   counted.
 * @returns The same object when the filter stays where it is, otherwise a copy with it moved to
 *   `to`.
 */
function moveFilterKey(
  filters: Record<string, Filter>,
  from: string,
  to: string,
  expression: string,
): Record<string, Filter> {
  if (!filters[from] || countToken(expression, from) > 1) return filters;
  const next = { ...filters, [to]: filters[from] };
  delete next[from];
  return next;
}

/**
 * Renames the token at `from`, or else the first token of that name: a whole token, never a name
 * inside another token's.
 *
 * @param expr - The formula text.
 * @param from - Where the token was.
 * @param oldName - Its name.
 * @param newName - The name it takes.
 * @returns The formula with that token renamed; unchanged when there is no such token.
 */
export const replaceTokenAt = (
  expr: string,
  from: number,
  oldName: string,
  newName: string,
): string => {
  const tokens = fieldTokens(expr).filter((token) => token.closed && token.name === oldName);
  const token = tokens.find((t) => t.from === from) ?? tokens[0];
  return token ? expr.slice(0, token.from) + `[${newName}]` + expr.slice(token.to) : expr;
};

const columnTypeFromElement = (element: ContextEntry): FormulaColumn['type'] => {
  const t = String((element as { type?: unknown }).type ?? '').toLowerCase();
  if (t.includes('measure')) return 'measure';
  if (t.includes('date')) return 'datetime';
  if (t.includes('numeric')) return 'numeric';
  if (t.includes('text') || t.includes('attribute') || t.includes('dimension')) return 'text';
  return 'measure';
};

/** The small dialog's frame when the host gives none: the size study's medium size, centered. */
const DEFAULT_SMALL_BOX: FormulaEditorBox = { width: 720, height: 560 };
/** The large dialog's frame when the host gives none: the whole viewport, 40 px in. */
const DEFAULT_INSET: FormulaEditorInset = { top: 40, right: 40, bottom: 40, left: 40 };

/**
 * Where the dialog panel sits: the large size stretched over `inset`, the small one at `smallBox` —
 * centered unless the box has a position. Neither outgrows the viewport. Inline, because the host
 * decides it.
 *
 * @param size - The size the dialog is at.
 * @param inset - The large dialog's distances from the viewport edges.
 * @param smallBox - The small dialog's size and position.
 * @returns The panel's placement.
 */
const panelPlacement = (
  size: FormulaEditorSize,
  inset: FormulaEditorInset = DEFAULT_INSET,
  smallBox: FormulaEditorBox = DEFAULT_SMALL_BOX,
): React.CSSProperties => {
  if (size === 'large') return { position: 'absolute', ...inset };
  const { width, height, top, left } = smallBox;
  const box = { width, height, maxWidth: '100%', maxHeight: '100%' };
  return top === undefined || left === undefined
    ? box
    : { ...box, position: 'absolute', top, left };
};

/** The size the open editor is at, and how to switch it. */
interface DialogSizing {
  size: FormulaEditorSize;
  /** Switches to the other size; absent when the host fixes the size. */
  onToggleSize?: () => void;
}

/** Where the dialog opens: on the host's formula, or on one shared formula's Manage. */
export interface DialogEntry {
  /**
   * Opens on this shared formula's Manage as the dialog's root: nothing is open under it, so the
   * path starts with its name, and closing it — ×, Escape, after a delete — closes the dialog.
   */
  manageRoot?: SharedFormula;
  /**
   * Opens on a new formula for a shared formula being created, after Create formula: the title bar
   * reads Create formula and its steps; the footer offers Back and Next, which opens Details, where
   * the formula gets its name; a save that goes through calls `onCreated` instead of coming back to
   * the formula. Manage offers no Duplicate meanwhile: the host takes every save for the formula
   * being created.
   */
  createEntry?: { onCreated: () => void };
}

/** Props of {@link TitleButton}. */
interface TitleButtonProps {
  /** Tooltip and accessible name. */
  label: string;
  onClick?: () => void;
  /** For `styled(TitleButton)`. */
  className?: string;
  /** The `data-testid` host e2e suites find the button by. */
  testId?: string;
  /** The icon. */
  children: ReactNode;
}

/**
 * A borderless icon button of the title bar.
 *
 * @param props - The label, the click handler and the icon.
 * @returns The button.
 */
function TitleButton(props: TitleButtonProps) {
  const { label, onClick, className, testId, children } = props;
  return (
    <TitleIconButton
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={className}
      data-testid={testId}
    >
      {children}
    </TitleIconButton>
  );
}

/**
 * The create flow, as its title bar reads: New formula, then its steps. A key: show
 * `t(CREATE_FLOW)`.
 */
export const CREATE_FLOW = 'formulaEditor.editor.levels.createFormula';
/** The editor's own level as a crumb on the path of a level below it. */
const FORMULA_CRUMB = 'formulaEditor.editor.levels.yourFormula';
const NEW_FORMULA_CRUMB = 'formulaEditor.editor.levels.newFormula';
/** A formula Ranked by creates: its heading. */
const CREATE_NEW_FORMULA = 'formulaEditor.editor.levels.createNewFormula';
/** Saving the user's formula to the shared ones: the footer's button, and the step it opens. */
const SAVE_STEP = 'formulaEditor.editor.levels.saveAsShared';
/** The level a filter's Ranked by opens. */
const RANK_BY = 'formulaEditor.editor.levels.rankBy';
/**
 * The last step of Create formula: the formula's name, description and AI context, then Save. A
 * key: show `t(CREATE_SAVE_STEP)`.
 */
export const CREATE_SAVE_STEP = 'formulaEditor.editor.levels.details';
/**
 * The formula's own step, in Create formula and in the Edit wizard; also the editor's title when
 * the host names none. A key: show `t(CREATE_FORMULA_STEP)`.
 */
export const CREATE_FORMULA_STEP = 'formulaEditor.editor.levels.formula';

/**
 * The path without the user's own formula as its parent: Back leads there already, so the formula
 * reads only among the levels `…` folds, never as the one level shown.
 *
 * @param crumbs - The levels above the current one, outermost first.
 * @returns The levels to show.
 */
const withoutRootParent = (crumbs: TitleCrumb[]): TitleCrumb[] =>
  crumbs.at(-1)?.root ? crumbs.slice(0, -1) : crumbs;

/**
 * Back's name when it goes to a named level: `Back to Brand filter`.
 *
 * @param t - Translates.
 * @param name - The level's name, as the path reads it.
 * @returns The name.
 */
const backTo = (t: TFunction, name: string): string =>
  t('formulaEditor.editor.titleBar.backTo', { name, interpolation: { escapeValue: false } });

/** Props of {@link DialogTitleBar}. */
interface DialogTitleBarProps extends DialogSizing {
  title: string;
  /**
   * The levels above the editor's own, outermost first: the popup the host opened it from (see
   * `FormulaEditorProps.origin`), or the levels a formula for Ranked by sits on.
   */
  above: TitleCrumb[];
  /** Back at the editor's own level, to the last of `above`; below it, Back goes one level up. */
  onBack?: () => void;
  onClose?: () => void;
  /**
   * A level below the editor — a step, Manage or an edit flow: the levels above it, read before the
   * title, and the Back that returns one level up.
   */
  path?: { crumbs: TitleCrumb[]; backLabel: string; onBack: () => void };
  /** Said after the title, at the editor's own level: what and from where a new formula is. */
  note?: string;
  /** A flow's steps, after the title: `Setup › Formula › Details`. */
  steps?: FlowStep[];
  /** Back's name at the editor's own level, when no crumb above names where it goes. */
  backLabel?: string;
}

/**
 * The dialog's title bar: Back when there is somewhere to go back to, the path, Expand or Collapse
 * when the size can change, and Close. The path starts with the popup the host opened the editor
 * from, when it named one, and goes down to the current level. Only the parent reads in the path;
 * the levels above it fold into `…`, and the user's own formula is never the parent shown, Back
 * leads there: `← AOV › Edit formula`, `← … › Brand filter › Rank by`. Back goes one level up;
 * every crumb goes straight to its level.
 *
 * @param props - The title, the size, the levels above and below the editor's own and the bar's
 *   handlers.
 * @returns The title bar.
 */
function DialogTitleBar(props: DialogTitleBarProps) {
  const { title, size, onToggleSize, above, onBack, onClose, path, note, steps, backLabel } = props;
  const { t } = useEditorTranslation();
  const last = above[above.length - 1];
  const back = path
    ? { label: path.backLabel, onClick: path.onBack }
    : onBack && {
        label: backLabel ?? (last ? backTo(t, last.label) : t(BACK)),
        onClick: onBack,
      };
  return (
    <TitleBar>
      {back && (
        <BackButton
          label={back.label}
          onClick={back.onClick}
          testId="csdk-formula-editor-header-back-button"
        >
          <ChevronLeftIcon size={16} color={T.iconPrimary} />
        </BackButton>
      )}
      <TitlePath
        crumbs={withoutRootParent([...above, ...(path?.crumbs ?? [])])}
        title={title}
        note={note}
        steps={steps}
      />
      {onToggleSize && (
        <>
          <TitleButton
            label={t(
              size === 'small' ? 'formulaEditor.common.expand' : 'formulaEditor.common.collapse',
            )}
            onClick={onToggleSize}
          >
            {size === 'small' ? (
              <ExpandIcon color={T.iconPrimary} />
            ) : (
              <CollapseIcon color={T.iconPrimary} />
            )}
          </TitleButton>
          <TitleDivider />
        </>
      )}
      <TitleButton label={t('formulaEditor.common.close')} onClick={onClose}>
        <CloseIcon color={T.iconPrimary} />
      </TitleButton>
    </TitleBar>
  );
}

/**
 * Title-bar text when the host does not name the task (see `FormulaEditorProps.heading`): a new
 * formula is just Formula; one opened with an expression already in it is Edit formula. A key.
 */
const DEFAULT_HEADING = CREATE_FORMULA_STEP;

/**
 * Calls a host's callback as a promise. One that throws at once rejects it instead, so the flow's
 * catch runs: its busy state ends and it says why, where a throw would leave "Saving…" for good.
 *
 * @param call - Calls the host's callback; it runs at once, as before.
 * @returns What the callback returned, as a promise.
 */
const callHost = <T,>(call: () => T | PromiseLike<T>): Promise<T> =>
  new Promise<T>((resolve) => resolve(call()));

/** Props of {@link FormulaLevel}. */
type FormulaLevelProps = FormulaEditorProps &
  DialogSizing &
  DialogEntry & {
    /** The dialog's element, which Tab keeps to; shared by every level. */
    keysRef: RefObject<HTMLElement | null>;
    /** Told the title of the level on top, for the dialog's name. */
    onTitle: (title: string) => void;
    /**
     * A formula for Ranked by, opened inside another level: the levels it sits on, outermost
     * first, and the editor's own × — which closes every level.
     */
    nesting?: { crumbs: TitleCrumb[]; onClose?: () => void };
  };

/**
 * One formula in the editor's frame: the formula card, its results preview and the AI prompt bar,
 * beside a functions / columns / shared-formulas rail, with the steps that stand in for them — a
 * token's filter, its Ranked by, Save, Manage. A formula for Ranked by is another level opened over
 * this one, in the same frame, as deep as it goes.
 *
 * @param props - The editor's props, the dialog's element and title, and where the level sits.
 * @returns The level's title bar, body, steps, footer and popovers, and the level opened over it.
 */
function FormulaLevel(props: FormulaLevelProps) {
  const { t } = useEditorTranslation();
  const {
    manageRoot,
    createEntry,
    dataSource,
    columns,
    defaultExpression = '',
    defaultTitle = '',
    defaultColumnFilters = {},
    defaultContext = {},
    size,
    onToggleSize,
    heading = t(DEFAULT_HEADING),
    onBack,
    origin,
    keysRef,
    onTitle,
    nesting,
    catalog: hostCatalog,
    outputType = 'measure',
    savedFormulas: hostSavedFormulas = NO_SHARED_FORMULAS,
    serverValidation = true,
    config,
    enableAi = true,
    onRequestAiFormula,
    onExplainFormula,
    onChange,
    onSubmit,
    onSaveSharedFormula: hostSaveSharedFormula,
    onUpdateSharedFormula: hostUpdateSharedFormula,
    onDeleteSharedFormula: hostDeleteSharedFormula,
    onCancel,
  } = props;

  // Shared formulas follow the instance's setting, narrowed by the host's: off, the editor offers
  // none, and the host's list and callbacks go unused. Not known yet reads as off, so the Formulas
  // tab does not show and then go.
  const sharedFormulasOn = useSharedFormulasEnabled(config?.sharedFormulas) === true;
  // The shared formulas deleted while the editor is open, here or from a level over this one: they
  // are gone, also while the host's list still has them.
  const [deletedOids, setDeletedOids] = useState<ReadonlySet<string>>(() => new Set());
  const savedFormulas = useMemo(() => {
    if (!sharedFormulasOn) return NO_SHARED_FORMULAS;
    if (deletedOids.size === 0) return hostSavedFormulas;
    return hostSavedFormulas.filter((formula) => !formula.oid || !deletedOids.has(formula.oid));
  }, [sharedFormulasOn, hostSavedFormulas, deletedOids]);
  const onSaveSharedFormula = sharedFormulasOn ? hostSaveSharedFormula : undefined;
  const onUpdateSharedFormula = sharedFormulasOn ? hostUpdateSharedFormula : undefined;
  const onDeleteSharedFormula = sharedFormulasOn ? hostDeleteSharedFormula : undefined;

  const title = defaultTitle;
  // A name the host sends that a token cannot hold as it is — brackets that do not nest — is renamed
  // once, as the formula comes in. Token filters the formula still holds come onto their tokens, as
  // a shared formula's do; a filter the host lifted itself wins.
  const [incoming] = useState(() => {
    const named = withTokenNames(
      defaultExpression,
      defaultContext,
      defaultColumnFilters,
      columns.map((column) => column.name),
    );
    const own = liftFieldScopedFilters(named.expression, named.context);
    return {
      expression: own.expression,
      context: own.context,
      filters: { ...own.columnFilters, ...named.filters },
    };
  });
  const [expression, setExpression] = useState(incoming.expression);
  const [columnFilters, setColumnFilters] = useState<Record<string, Filter>>(incoming.filters);
  const [aliasColumns, setAliasColumns] = useState<Record<string, FormulaColumn>>({});
  const [externalContext, setExternalContext] = useState<Record<string, ContextEntry>>(
    () => incoming.context,
  );
  const [chipTarget, setChipTarget] = useState<ChipTarget | null>(null);
  // A token whose filter is being edited, in a step that replaces the editor's body.
  const [filterStep, setFilterStep] = useState<ChipTarget | null>(null);
  // Ranked by: a level over the filter step, for what the filter's ranking ranks by.
  const [rankedBy, setRankedBy] = useState<RankingMeasureRequest | null>(null);
  // A formula to rank by: another level of the editor, opened over Ranked by — on the formula the
  // ranking has, to edit it, or on none.
  const [rankingFormula, setRankingFormula] = useState<{ measure?: CalculatedMeasure } | null>(
    null,
  );
  // The results preview's height, once the splitter above it has set one.
  const [previewHeight, setPreviewHeight] = useState<number | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  // Save as shared: the current formula, saved as a new shared formula, in a step.
  const [saveStep, setSaveStep] = useState(false);
  const [sharedBusy, setSharedBusy] = useState(false);
  const [sharedError, setSharedError] = useState<string | null>(null);
  // A save refused for its name, said under Name instead of above the footer.
  const [sharedNameError, setSharedNameError] = useState<string | null>(null);
  // Manage: one shared formula in place of the editor's body. Edit shared formula and Edit details open
  // from it and come back to it.
  const [manageFor, setManageFor] = useState<SharedFormula | null>(manageRoot ?? null);
  // Edit details of the formula under management.
  const [detailsOpen, setDetailsOpen] = useState(false);
  // The Edit wizard's details as typed, kept while its formula step is back in view.
  const [wizardDetails, setWizardDetails] = useState<SharedFormulaStepDraft | null>(null);
  // Delete, asked in a modal over the whole screen.
  const [deleteOpen, setDeleteOpen] = useState(false);
  // The rail's tab: Columns first, and again for Edit shared formula, which gives the user's tab back when
  // it ends.
  const [railTab, setRailTab] = useState<PanelTab>(DEFAULT_PANEL_TAB);
  // The rail's width in the small dialog, which Manage's panel takes in turn.
  const [railWidth, setRailWidth] = useState<number | undefined>(undefined);
  const rememberRailWidth = useCallback((width: number) => {
    // A rail out of view measures 0, which is no width for Manage to take.
    if (width > 0) setRailWidth((known) => (known === width ? known : width));
  }, []);
  // Every hover card in the editor waits for the pointer to rest — see `useHoverIntent`.
  const sharedHover = useHoverIntent<{ formula: SharedFormula; anchor: DOMRect }>();
  const hoveredShared = sharedHover.hovered;
  /**
   * Edit shared formula: the whole editor is on ONE shared formula, with the user's own formula stashed
   * so leaving gives it back — to Manage, where the session was opened.
   */
  const [editSession, setEditSession] = useState<EditSession | null>(null);

  // The formula under management as the list has it now: after a save, the list's copy is newer.
  const managedFormula = useMemo(
    () =>
      manageFor &&
      (savedFormulas.find((formula) => sameSharedFormula(formula, manageFor)) ?? manageFor),
    [manageFor, savedFormulas],
  );
  // Usage drives Used in and the reach line, so it is loaded for the formula under management — and
  // not asked for while shared formulas are off.
  const usageOid = sharedFormulasOn ? manageFor?.oid : undefined;
  const { usage, isLoading: usageLoading } = useFormulaUsage(usageOid);
  // Edit and Delete are offered only once the instance says the user may — asked for the formula
  // the gates below read, which may get its `oid` from the list after Manage opened.
  const permissions = useFormulaPermissions(sharedFormulasOn ? managedFormula?.oid : undefined);
  const mayEdit = !permissions.isLoading && permissions.canEdit;
  const mayDelete = !permissions.isLoading && permissions.canDelete;
  const { app } = useSisenseContext();
  const dashboardHref = useMemo(() => {
    const base = app?.httpClient.url;
    if (!base) return undefined;
    return (oid: string) => `${base}app/main/dashboards/${encodeURIComponent(oid)}`;
  }, [app]);
  const [history, setHistory] = useState({ canUndo: false, canRedo: false });
  // Bumped when Edit details renames a token in the user's formula: the rename follows a save, so
  // it is not the user's to undo, and the formula's history starts over, as after an edit session.
  const [ownHistory, setOwnHistory] = useState(0);
  const editorRef = useRef<CodeEditorHandle | null>(null);

  // The latest `onChange`, so a host that passes a new callback each render is not called again for
  // an unchanged draft. Written in a layout effect, so it is current before the draft effect runs.
  const onChangeRef = useRef(onChange);
  useLayoutEffect(() => {
    onChangeRef.current = onChange;
  });

  /**
   * The host's columns with `merged` filled in from the element. Everything that reads a column
   * goes through this — the browser list AND the card on a token — so the same column cannot offer
   * one menu in the list and another in the formula.
   */
  const hostColumns = useMemo(() => columns.map(withMergedFlag), [columns]);
  const externalColumns = useMemo(
    () => contextColumns(externalContext, hostColumns),
    [externalContext, hostColumns],
  );
  const effectiveColumns = useMemo(
    () => [...hostColumns, ...Object.values(aliasColumns), ...externalColumns],
    [hostColumns, aliasColumns, externalColumns],
  );
  const columnByName = useMemo(
    () => new Map(effectiveColumns.map((c) => [c.name, c] as const)),
    [effectiveColumns],
  );
  // The checks and the AI prompt read the catalogue in English; the user reads it in their language.
  const catalog = useMemo(() => hostCatalog ?? englishCatalog(), [hostCatalog]);
  const effectiveCatalog = useMemo(
    () => filterCatalogForOutputType(catalog, outputType),
    [catalog, outputType],
  );
  const shownCatalog = useMemo(
    () =>
      filterCatalogForOutputType(
        hostCatalog ?? resolveCatalog(defaultFunctionCatalog, t),
        outputType,
      ),
    [hostCatalog, outputType, t],
  );
  // A function the other output type has reads as unavailable here, not as unknown.
  const validation = useMemo(() => ({ allFunctions: catalog, outputType }), [catalog, outputType]);
  // The rail lists the shared formulas this output type can use, as Fusion's list does.
  const listedFormulas = useMemo(
    () => savedFormulas.filter((formula) => sharedFormulaOutputType(formula) === outputType),
    [savedFormulas, outputType],
  );
  // Manage shows the formula the way Edit shared formula opens it, in the same editor, read only.
  const managedDraft = useMemo(
    () =>
      managedFormula
        ? sharedFormulaDraft(
            managedFormula,
            columns.map((column) => column.name),
          )
        : null,
    [managedFormula, columns],
  );
  const managedColumns = useMemo(
    () => [...hostColumns, ...contextColumns(managedDraft?.externalContext ?? {}, hostColumns)],
    [hostColumns, managedDraft],
  );
  const managedFiltered = useMemo(
    () => Object.keys(managedDraft?.columnFilters ?? {}),
    [managedDraft],
  );

  const diagnostics = useMemo(
    () => validateFormula(expression, effectiveCatalog, effectiveColumns, validation, t),
    [expression, effectiveCatalog, effectiveColumns, validation, t],
  );
  const clientErrorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const isEmpty = expression.trim().length === 0;
  const columnsWithFilters = useMemo(() => Object.keys(columnFilters), [columnFilters]);
  // Each token's filter as the query definition's chips say it, for its card and its chip's funnel:
  // the value alone, as both already name the column, and a measure under the name the user gave it.
  const filterTexts = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(columnFilters).map(([name, filter]) => [
          name,
          toReadableFilterValue(filter, t, nameAsWritten),
        ]),
      ),
    [columnFilters, t],
  );

  const draftContext = useMemo<Record<string, ContextEntry>>(() => {
    // Only what the expression still names: rebinding a token (Sum -> Average) registers a new
    // entry and leaves the old one behind, and a saved formula should not carry those.
    const used = new Set(extractTokenNames(expression));
    const ctx: Record<string, ContextEntry> = {};
    for (const [name, element] of Object.entries(externalContext)) {
      if (used.has(name)) ctx[name] = element;
    }
    for (const [name, column] of Object.entries(aliasColumns)) {
      if (used.has(name)) ctx[name] = column.element;
    }
    return ctx;
  }, [aliasColumns, externalContext, expression]);

  // The preview and the server check read the formula, not its title: with the title in, a renamed
  // formula would be a new measure, and the preview would run its query again. What leaves the
  // editor is built from the whole draft (see `outgoingMeasure`). Both are what every exit reads,
  // so nothing in them refers to a shared formula deleted while the editor is open.
  const formulaOnly: FormulaDraft = useMemo(
    () =>
      draftWithoutDeleted(
        { title: '', expression, context: draftContext, columnFilters },
        deletedOids,
      ),
    [expression, draftContext, columnFilters, deletedOids],
  );
  const draft: FormulaDraft = useMemo(() => ({ ...formulaOnly, title }), [formulaOnly, title]);

  const measure = useMemo(() => {
    if (clientErrorCount > 0 || isEmpty) return null;
    try {
      return draftToMeasure(formulaOnly, columns, outputType);
    } catch {
      return null;
    }
  }, [clientErrorCount, isEmpty, formulaOnly, columns, outputType]);

  // A calculated dimension's preview lists its values: the formula as a calculated attribute.
  const valuesAttribute = useMemo(() => {
    if (outputType !== 'calculatedDimension') return undefined;
    if (clientErrorCount > 0 || isEmpty) return null;
    try {
      return draftToAttribute(formulaOnly, columns);
    } catch {
      return null;
    }
  }, [outputType, clientErrorCount, isEmpty, formulaOnly, columns]);

  const { isValidating, serverDiagnostic, dataType } = useServerValidation({
    dataSource,
    measure,
    expressionLength: expression.length,
    enabled: serverValidation,
    calculatedDimension: outputType === 'calculatedDimension',
  });

  const firstError = useMemo(() => diagnostics.find((d) => d.severity === 'error'), [diagnostics]);
  const errorMessage = firstError?.message ?? serverDiagnostic?.message ?? null;
  const errorCount = clientErrorCount + (serverDiagnostic ? 1 : 0);
  // A save waits for the server's check, as the legacy editor's OK does: the host stores the type
  // the check reads (`dataType`), so it has to be the type of the formula as it is now.
  const canSubmit = !!measure && !serverDiagnostic && !isValidating;
  const previewSettled = usePreviewSettled(
    measure,
    serverValidation ? { isValidating, failed: !!serverDiagnostic } : null,
  );

  // Edit shared formula works on a shared formula, not on the user's: the host hears nothing of it, and
  // hears the user's formula again once the session gives it back.
  useEffect(() => {
    if (!editSession) onChangeRef.current?.(draft);
  }, [draft, editSession]);

  // --- AI assist ---
  const applyAiExpression = useCallback((next: string) => {
    setExpression(next);
    editorRef.current?.focus();
  }, []);
  // `enableAi: false` is the old all-or-nothing switch; `config.ai` refines it per feature.
  const aiConfig = config?.ai;
  const ai = useFormulaAiController({
    generateEnabled: enableAi && aiConfig?.generateFormula !== false,
    explainEnabled: enableAi && aiConfig?.explainFormula !== false,
    expression,
    columns: effectiveColumns,
    catalog: effectiveCatalog,
    outputType,
    dataSource,
    onRequestAiFormula,
    onExplainFormula,
    onApplyExpression: applyAiExpression,
  });
  const decide = !!ai.generate.suggestion;
  const explainActive = ai.explain.busy || !!ai.explain.result || !!ai.explain.error;
  // Into Edit shared formula and out of it, no AI work crosses over: a suggestion still on its way would
  // land in the other formula, and an explanation would read as the other formula's.
  const { dismiss: dismissGenerate } = ai.generate;
  const { dismiss: dismissExplain } = ai.explain;
  const resetAi = useCallback(() => {
    dismissGenerate();
    dismissExplain();
    setAiPrompt('');
  }, [dismissGenerate, dismissExplain]);

  // --- insert / edit handlers ---
  /**
   * Registers a token binding and returns the name it ended up under. A binding identical to one
   * already registered reuses its name; a different column asking for the same generated label gets
   * a suffixed one, so two `Total Cost` tokens never collapse into each other.
   */
  const registerToken = useCallback(
    (bound: FormulaColumn, replacing?: string): string => {
      const taken = columnByName.get(bound.name);
      const isSame =
        taken !== undefined && (taken.name === replacing || readsTheSame(taken, bound));
      const names = new Set(effectiveColumns.map((c) => c.name));
      if (replacing) names.delete(replacing);
      const name = isSame ? bound.name : uniqueName(bound.name, names);
      const entry = name === bound.name ? bound : { ...bound, name };
      setAliasColumns((prev) => ({ ...prev, [name]: entry }));
      return name;
    },
    [columnByName, effectiveColumns],
  );

  /**
   * Adds a column to the formula under an aggregation.
   *
   * The aggregation is a property of the token, not a function written around it: the text gains
   * only `[Total Cost]`, and the context entry registered for it is what carries `Sum` on `Cost`.
   * A date level works the same way — the token binds to that level's attribute.
   *
   * It takes the column itself, not its name: names repeat across tables, and a lookup by name would
   * bind `Brand ID` of whichever table was listed last.
   */
  const handleInsertAggregated = useCallback(
    (source: FormulaColumn, option: AggregationOption) => {
      const bound = bindToken(source, option);
      if (!bound) {
        // Nothing to bind to (a level this dimension does not expose) — insert the plain reference.
        editorRef.current?.insertText(`[${source.name}]`, 0);
        return;
      }
      editorRef.current?.insertText(`[${registerToken(bound)}]`, 0);
    },
    [registerToken],
  );

  // A column picked from the suggestions by its own entry: a name another table's column also has
  // binds whichever was listed last, so that one takes a name of its own, as from the Columns tab.
  const tokenForColumn = useCallback(
    (column: FormulaColumn) => {
      const picked = { ...column, originalName: column.originalName ?? column.name };
      const bound = effectiveColumns.find(
        (c) => columnByName.get(c.name) === c && readsTheSame(c, picked),
      );
      if (bound) return bound.name;
      const name = uniqueName(column.name, new Set(effectiveColumns.map((c) => c.name)));
      // Registered once the pick is in: the editor asks in the middle of its own update, and a host
      // that renders on every state change would redraw the editor inside it.
      queueMicrotask(() => setAliasColumns((prev) => ({ ...prev, [name]: { ...picked, name } })));
      return name;
    },
    [columnByName, effectiveColumns],
  );

  const handleInsertColumn = useCallback(
    (name: string) => {
      const source = columnByName.get(name);
      if (!source) {
        editorRef.current?.insertText(`[${name}]`, 0);
        return;
      }
      handleInsertAggregated(source, defaultAggregationFor(source));
    },
    [columnByName, handleInsertAggregated],
  );
  const handleInsertFunction = useCallback((entry: FunctionEntry) => {
    // CASE goes in as a keyword and a space, as Fusion inserts it; anything else as a call.
    if (entry.insertAsIs) editorRef.current?.insertText(`${entry.name} `, 0);
    else editorRef.current?.insertText(`${entry.name}()`, 1);
  }, []);

  /** The token a shared formula goes in under, and the context entry to register for it, if any. */
  const sharedFormulaToken = useCallback(
    (formula: SharedFormula, justCreated = false): { name: string; entry?: ContextEntry } => {
      // The same shared formula again reads by the token it already has: one formula, one name.
      // Only a name another column or formula holds still needs a number to stay apart from it.
      // A formula just created has no token yet: a copy under its name is another formula.
      const existing = justCreated
        ? undefined
        : effectiveColumns.find(
            (column) => column.sharedFormula && refersToSharedFormula(column.element, formula),
          );
      const name =
        existing?.name ??
        uniqueName(asTokenName(formula.name), new Set(effectiveColumns.map((c) => c.name)));
      // A token the user renamed keeps its own entry; any other reads the formula as it is now.
      if (existing && existing.name in aliasColumns) return { name };
      return { name, entry: sharedFormulaEntry(formula, effectiveColumns) };
    },
    [effectiveColumns, aliasColumns],
  );

  const handleInsertSharedFormula = useCallback(
    (formula: SharedFormula) => {
      const { name, entry } = sharedFormulaToken(formula);
      if (entry) setExternalContext((prev) => ({ ...prev, [name]: entry }));
      editorRef.current?.insertText(`[${name}]`, 0);
    },
    [sharedFormulaToken],
  );

  // A shared formula picked from the suggestions goes in as from the Formulas tab, registered once
  // the pick is in, as a column's token is.
  const tokenForSharedFormula = useCallback(
    (formula: SharedFormula) => {
      const { name, entry } = sharedFormulaToken(formula);
      if (entry) queueMicrotask(() => setExternalContext((prev) => ({ ...prev, [name]: entry })));
      return name;
    },
    [sharedFormulaToken],
  );

  // The suggestions offer what the prototype's do: the data model's columns and the shared formulas
  // the Formulas tab lists, not the tokens already in the formula. As in the tab, a formula under
  // edit cannot go into itself.
  const suggestions = useMemo<FormulaSuggestions>(
    () => ({
      columns: hostColumns,
      sharedFormulas: listedFormulas.filter((f) => f.name !== editSession?.formula.name),
      tokenForColumn,
      tokenForSharedFormula,
    }),
    [hostColumns, listedFormulas, editSession, tokenForColumn, tokenForSharedFormula],
  );

  // A formula pasted from another formula names its shared formulas by title alone. A name that no
  // column or token here has, but a shared formula the suggestions offer does, goes in as that
  // formula, as from the Formulas tab — matched by name, as a loaded formula's copies are, else by
  // the token its name goes in as (`Sales [EU` as `Sales (EU`).
  const handlePaste = useCallback(
    (names: string[]) => {
      const pasted: Record<string, ContextEntry> = {};
      for (const name of names) {
        const formula = columnByName.has(name)
          ? undefined
          : suggestions.sharedFormulas.find((f) => f.name === name) ??
            suggestions.sharedFormulas.find((f) => asTokenName(f.name) === name);
        if (formula) pasted[name] = sharedFormulaEntry(formula, effectiveColumns);
      }
      if (Object.keys(pasted).length === 0) return;
      // Registered once the paste is in, as a picked suggestion is.
      queueMicrotask(() => setExternalContext((prev) => ({ ...prev, ...pasted })));
    },
    [columnByName, suggestions, effectiveColumns],
  );

  // Field-card hover intent. The chip, the card, and the aggregation submenu are one "hover group":
  // a shared counter (enter ++ / leave --) closes the card only when the pointer has left ALL of
  // them. A counter (rather than per-element cancel/schedule) avoids the enter-before-leave race
  // when moving between overlapping fixed elements (card → submenu), which otherwise closed the card.
  const chipCloseRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chipHoverN = useRef(0);
  // Set while the card's own change — a new aggregation renames its token — comes back from the
  // editor, which closes a token's card on any other change. Cleared once that change is committed.
  const ownChipChange = useRef(false);
  useEffect(() => {
    ownChipChange.current = false;
  }, [expression]);
  const cancelChipClose = useCallback(() => {
    if (chipCloseRef.current) clearTimeout(chipCloseRef.current);
    chipCloseRef.current = null;
  }, []);
  const chipOpenRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelChipOpen = useCallback(() => {
    if (chipOpenRef.current) clearTimeout(chipOpenRef.current);
    chipOpenRef.current = null;
  }, []);
  const openChipCard = useCallback(
    (name: string, element: HTMLElement, from: number) => {
      cancelChipClose();
      cancelChipOpen();
      chipHoverN.current = 1; // the pointer is on the chip
      setChipTarget({ name, element, from });
    },
    [cancelChipClose, cancelChipOpen],
  );
  /**
   * The hover path waits for the pointer to rest; a click has already said what it wants and opens
   * the card at once.
   */
  const hoverChipCard = useCallback(
    (name: string, element: HTMLElement, from: number) => {
      cancelChipClose();
      cancelChipOpen();
      chipHoverN.current = 1;
      chipOpenRef.current = setTimeout(() => {
        chipOpenRef.current = null;
        setChipTarget({ name, element, from });
      }, HOVER_OPEN_DELAY);
    },
    [cancelChipClose, cancelChipOpen],
  );
  const chipGroupEnter = useCallback(() => {
    chipHoverN.current += 1;
    cancelChipClose();
  }, [cancelChipClose]);
  const chipGroupLeave = useCallback(() => {
    // A card that was never shown has nothing to close — abandon the pending open instead.
    cancelChipOpen();
    chipHoverN.current = Math.max(0, chipHoverN.current - 1);
    if (chipHoverN.current === 0) {
      cancelChipClose();
      chipCloseRef.current = setTimeout(() => {
        chipHoverN.current = 0;
        setChipTarget(null);
      }, 250);
    }
  }, [cancelChipClose, cancelChipOpen]);
  useEffect(
    () => () => {
      cancelChipClose();
      cancelChipOpen();
    },
    [cancelChipClose, cancelChipOpen],
  );

  const handleChipClick = openChipCard;

  /**
   * The library entry a shared-formula token stands for: by its `oid` when the token refers to one,
   * otherwise by name, then by definition. This is what lets the card show a description and offer
   * Manage.
   */
  const chipSharedFormula = useMemo(() => {
    const token = chipTarget ? columnByName.get(chipTarget.name) : undefined;
    const definition = definitionOf(token);
    if (!definition) return undefined;
    const oid = sharedFormulaOidOf(token?.element);
    return (
      (oid ? savedFormulas.find((formula) => formula.oid === oid) : undefined) ??
      savedFormulas.find((formula) => formula.name === token?.originalName) ??
      savedFormulas.find((formula) => formula.name === chipTarget?.name) ??
      savedFormulas.find((formula) => formula.expression === definition)
    );
  }, [chipTarget, columnByName, savedFormulas]);

  /**
   * Rebinds the token to a different aggregation.
   *
   * The formula is not rewritten: same line, same brackets, same position. Only the token's bound
   * element changes, and with it the generated label — unless the user renamed it, in which case
   * their name stays and only the binding moves.
   *
   * Any filter on the token goes with the old binding. Only an *All-items* column can carry one, so
   * a filter cannot survive a change of aggregation; dropping it here keeps the model honest rather
   * than leaving a filter the card can no longer show or remove.
   */
  const handleChangeAggregation = useCallback(
    (option: AggregationOption) => {
      const target = chipTarget;
      const current = target ? columnByName.get(target.name) : undefined;
      if (!target || !current) return;
      const bound = bindToken(
        current,
        option,
        current.renamed ? { name: current.name, renamed: true } : {},
      );
      if (!bound) return;
      const name = registerToken(bound, current.name);
      if (name !== current.name) {
        ownChipChange.current = true;
        setExpression((prev) => replaceTokenAt(prev, target.from, current.name, name));
      }
      // Only this occurrence moves to the new name; the others still answer to the old one, and
      // keep its filter.
      const othersRemain = name !== current.name && countToken(expression, current.name) > 1;
      setColumnFilters((prev) =>
        othersRemain ? clearFilterKeys(prev, name) : clearFilterKeys(prev, current.name, name),
      );
      // The card stays open on the token, under its new name, so the change can be seen and made
      // again; it stays where it is, its chip redrawn under it.
      setChipTarget({ ...target, name });
    },
    [chipTarget, columnByName, expression, registerToken],
  );

  /**
   * Replaces a shared-formula token with the definition it stands for. Only that token changes; the
   * definition's own context comes with it, so its inner tokens still resolve, and from then on the
   * copy is the user's own — the library formula no longer reaches it.
   */
  const handleFlatten = useCallback(() => {
    const target = chipTarget;
    if (!target || !definitionOf(columnByName.get(target.name))) return;
    const detached = detachSharedToken(
      { expression, externalContext, aliasColumns },
      target.from,
      target.name,
      columnByName,
    );
    unstable_batchedUpdates(() => {
      setExternalContext(detached.externalContext);
      setExpression(detached.expression);
      setChipTarget(null);
    });
  }, [aliasColumns, chipTarget, columnByName, expression, externalContext]);

  /** Renames just this token. The column it reads, and the rest of the formula, are untouched. */
  const handleRename = useCallback(
    (oldName: string, newName: string) => {
      const target = chipTarget;
      const trimmed = asTokenName(newName.trim());
      const source = target ? columnByName.get(oldName) : undefined;
      if (!target || !trimmed || trimmed === oldName || !source) {
        setChipTarget(null);
        return;
      }
      const rebound = bindToken(source, source.aggregation ?? ALL_ITEMS, { name: trimmed });
      const bound: FormulaColumn = rebound ?? { ...source, name: trimmed, renamed: true };
      const unique = registerToken(bound, oldName);
      setExpression((prev) => replaceTokenAt(prev, target.from, oldName, unique));
      setColumnFilters((prev) => moveFilterKey(prev, oldName, unique, expression));
      setChipTarget(null);
    },
    [chipTarget, columnByName, expression, registerToken],
  );

  /**
   * The user's own edit of a token's filter: a step of the formula's undo history, as a change of
   * its text is. The editor keeps it, and hands the filters back on Undo and Redo.
   */
  const editTokenFilters = useCallback(
    (update: (filters: Record<string, Filter>) => Record<string, Filter>) => {
      if (editorRef.current) editorRef.current.updateTokenFilters(update);
      else setColumnFilters(update);
    },
    [],
  );

  /**
   * The filters Undo or Redo hands back, minus each one on a token bound since to an aggregation:
   * that token can no longer carry it. A token with no column keeps its filter, for Undo to bring
   * back with it.
   */
  const handleTokenFiltersChange = useCallback(
    (filters: Record<string, Filter>) =>
      setColumnFilters(
        Object.fromEntries(
          Object.entries(filters).filter(([name]) => {
            const column = columnByName.get(name);
            return !column || canFilterToken(column);
          }),
        ),
      ),
    [columnByName],
  );

  const applyOccurrenceFilter = useCallback(
    (target: ChipTarget, chosen: Filter) => {
      // Include all constrains nothing: the occurrence keeps no filter, and shows none.
      const filter = isIncludeAllMembersFilter(chosen) ? null : chosen;
      if (countToken(expression, target.name) > 1) {
        if (!filter && !columnFilters[target.name]) return;
        const unique = uniqueName(target.name, new Set(effectiveColumns.map((c) => c.name)));
        const source = columnByName.get(target.name);
        if (source)
          setAliasColumns((prev) => ({
            ...prev,
            [unique]: { ...source, name: unique, originalName: source.originalName ?? source.name },
          }));
        // The filter comes with a change of the text: one step of the history with it.
        setExpression((prev) => replaceTokenAt(prev, target.from, target.name, unique));
        if (filter) setColumnFilters((prev) => ({ ...prev, [unique]: filter }));
      } else {
        editTokenFilters((prev) =>
          filter ? { ...prev, [target.name]: filter } : clearFilterKeys(prev, target.name),
        );
      }
    },
    [expression, effectiveColumns, columnByName, columnFilters, editTokenFilters],
  );

  /** A field or a formula to rank by: set on the filter, and back down to it. */
  const pickRanking = useCallback(
    (measure: Measure) => {
      rankedBy?.onPick(measure);
      unstable_batchedUpdates(() => {
        setRankingFormula(null);
        setRankedBy(null);
      });
    },
    [rankedBy],
  );

  const handleFilterChange = useCallback(
    (name: string, filter: Filter | null) =>
      editTokenFilters((prev) =>
        filter ? { ...prev, [name]: filter } : clearFilterKeys(prev, name),
      ),
    [editTokenFilters],
  );

  /**
   * The formula as it leaves the editor: the previewed measure, with each shared formula in it kept
   * as a reference — also one that came in as a copy, with a formula loaded for editing.
   */
  const outgoingMeasure = useCallback(
    () =>
      measure &&
      draftToMeasure(
        { ...draft, context: referenceSharedFormulas(draft.context, savedFormulas) },
        columns,
        outputType,
      ),
    [measure, draft, savedFormulas, columns, outputType],
  );

  const handleSubmit = useCallback(() => {
    const submitted = outgoingMeasure();
    if (submitted) onSubmit?.(submitted, dataType ? { ...draft, dataType } : draft);
  }, [outgoingMeasure, onSubmit, draft, dataType]);

  const openSaveShared = useCallback(() => {
    setSharedError(null);
    // The step opens on the formula's own name: a name refused last time is not this one.
    setSharedNameError(null);
    setSaveStep(true);
  }, []);

  const openManage = useCallback(
    (formula: SharedFormula) => {
      sharedHover.close();
      setSharedError(null);
      setDeleteOpen(false);
      setManageFor(formula);
    },
    [sharedHover],
  );

  const closeManage = useCallback(() => {
    // Manage as the dialog's root has nothing under it to go back to: closing it closes the dialog.
    if (manageRoot) {
      onCancel?.();
      return;
    }
    setManageFor(null);
    setDeleteOpen(false);
    setDetailsOpen(false);
  }, [manageRoot, onCancel]);

  /** Next in the Edit wizard: from the formula to its details. */
  const openDetails = useCallback(() => {
    setSharedError(null);
    setDetailsOpen(true);
  }, []);

  /** Back in the Edit wizard: from the details to the formula, as it was left. */
  const closeDetails = useCallback(() => {
    // A save in flight holds its step: its answer must land in the step that asked.
    if (sharedBusy) return;
    setSharedError(null);
    setDetailsOpen(false);
  }, [sharedBusy]);

  const startEditSession = useCallback(
    (formula: SharedFormula, wizard = false) => {
      const initial = sharedFormulaDraft(
        formula,
        columns.map((column) => column.name),
      );
      // One render, as on the way out (see `leaveEditSession`).
      unstable_batchedUpdates(() => {
        setSharedError(null);
        resetAi();
        setEditSession({
          formula,
          wizard,
          draft: { expression, columnFilters, aliasColumns, externalContext, railTab },
        });
        setExternalContext(initial.externalContext);
        setAliasColumns(initial.aliasColumns);
        setColumnFilters(initial.columnFilters);
        setExpression(initial.expression);
        setRailTab(DEFAULT_PANEL_TAB);
        setWizardDetails(null);
      });
    },
    [expression, columnFilters, aliasColumns, externalContext, railTab, resetAi, columns],
  );

  /**
   * Back to the user's formula from Edit shared formula or the Edit wizard. After a Save, its tokens
   * of that shared formula read it as saved, as in Fusion's own editor (see `draftWithSavedFormula`).
   *
   * @param saved - The shared formula as the save left it.
   */
  const leaveEditSession = useCallback(
    (saved?: SavedSharedFormula) => {
      if (!editSession) return;
      // The stashed formula knows the shared formula as the session opened it, even when the list
      // has renamed it since.
      const { draft, formula } = editSession;
      const next = saved
        ? draftWithSavedFormula(
            draft,
            formula,
            saved,
            hostColumns.map((column) => column.name),
          )
        : draft;
      // One render, wherever it is called from: a legacy root renders each update made outside
      // React's own events at once, and the user's formula would meet the session's context and
      // filters on the way — and preview that mix.
      unstable_batchedUpdates(() => {
        resetAi();
        setExpression(next.expression);
        setColumnFilters(draft.columnFilters);
        setAliasColumns(next.aliasColumns);
        setExternalContext(next.externalContext);
        setRailTab(draft.railTab);
        setEditSession(null);
        setDetailsOpen(false);
        setWizardDetails(null);
        setSharedError(null);
      });
    },
    [editSession, hostColumns, resetAi],
  );

  /**
   * Cancel, Back or Escape in an edit flow: back to Manage at once, without asking — only Save
   * writes, so what was changed is dropped. × closes the editor the same way.
   */
  const leaveFlow = useCallback(() => {
    // A save in flight holds its flow: its answer must land in the flow that asked.
    if (sharedBusy) return;
    unstable_batchedUpdates(() => {
      setSharedError(null);
      if (editSession) leaveEditSession();
      else setDetailsOpen(false);
    });
  }, [sharedBusy, editSession, leaveEditSession]);

  const handleHoverSharedRow = useCallback(
    (formula: SharedFormula | null, rect?: DOMRect) => {
      if (formula && rect) sharedHover.open({ formula, anchor: rect });
      // A short grace, so the pointer can cross into the card and use its Used in.
      else sharedHover.closeSoon();
    },
    [sharedHover],
  );

  /**
   * The formula once a shared formula is deleted: the instance detaches it from the formulas it
   * saved; this one is not saved yet, so the editor detaches it the same way — also the user's own
   * formula an edit session holds aside — and keeps it out of the formula from then on.
   */
  const forgetFormula = useCallback(
    (formula: SharedFormula) => {
      const { oid } = formula;
      if (!oid) return;
      const next = draftWithoutFormula(
        { expression, externalContext, aliasColumns },
        oid,
        columnByName,
      );
      // One render, also for a delete made from a level over this one, outside React's events.
      unstable_batchedUpdates(() => {
        setDeletedOids((prev) => new Set(prev).add(oid));
        setExternalContext(next.externalContext);
        setAliasColumns(next.aliasColumns);
        setExpression(next.expression);
        setEditSession(
          (session) =>
            session && {
              ...session,
              draft: {
                ...session.draft,
                ...draftWithoutFormula(
                  session.draft,
                  oid,
                  columnsByName(hostColumns, session.draft),
                ),
              },
            },
        );
      });
    },
    [expression, externalContext, aliasColumns, columnByName, hostColumns],
  );

  // A shared formula deleted from a level over this one — the formula for Ranked by — is gone for
  // this formula too, once the host has deleted it.
  const deleteFromAbove = useMemo(
    () =>
      onDeleteSharedFormula &&
      ((formula: SharedFormula) =>
        callHost(() => onDeleteSharedFormula(formula)).then(() => forgetFormula(formula))),
    [onDeleteSharedFormula, forgetFormula],
  );

  /** The delete the dialog runs once the user confirms; it says why, should this reject. */
  const handleDelete = useCallback((): Promise<void> => {
    const formula = managedFormula;
    // Shared formulas turned off while Delete was open: nothing can delete it, so it says so.
    if (!formula || !onDeleteSharedFormula) return Promise.reject(new Error(t(DELETE_FAILED)));
    // Gone: back to the user's own formula, in one render.
    return callHost(() => onDeleteSharedFormula(formula)).then(() =>
      unstable_batchedUpdates(() => {
        forgetFormula(formula);
        closeManage();
      }),
    );
  }, [managedFormula, onDeleteSharedFormula, closeManage, t, forgetFormula]);

  // The formulas a Duplicate is still saving: only their own Manage shows it busy.
  const [duplicating, setDuplicating] = useState<ReadonlySet<string>>(() => new Set());
  // Which Manage is up, for an answer that arrives later: a new one for every change of what it
  // shows — another formula, the same one opened again, an edit step in or out — and none once the
  // editor is gone.
  const manageSession = useRef({ id: 0, mounted: false });
  useEffect(() => {
    manageSession.current.id += 1;
  }, [manageFor, editSession, detailsOpen]);
  useEffect(() => {
    const session = manageSession.current;
    session.mounted = true;
    return () => {
      session.mounted = false;
    };
  }, []);
  /**
   * Manage's Duplicate: the formula saved again, with the same details, under a name no listed
   * formula has — `Copy of <name>`, then `Copy of <name> (1)` and on.
   */
  const handleDuplicate = useCallback(() => {
    const formula = managedFormula;
    if (!formula?.measure || !onSaveSharedFormula) return;
    const key = duplicateKey(formula);
    if (duplicating.has(key)) return;
    const kind = sharedFormulaOutputType(formula);
    // The copy is saved as the editor saves a formula of its kind.
    const definition =
      kind === 'calculatedDimension'
        ? measureFactory.customFormula(
            formula.measure.name,
            formula.measure.expression,
            withRawColumns(formula.measure.context),
            formula.measure.getFormat(),
            formula.measure.description,
          )
        : formula.measure;
    const askedIn = manageSession.current.id;
    const name = copyName(
      formula.name,
      savedFormulas.map((f) => f.name),
      NAME_MAX,
    );
    // The answer lands only in the Manage that asked, as it was: meanwhile the user may have closed
    // the dialog, opened another formula or this one again, or started to edit it.
    const stillAsking = () => manageSession.current.mounted && manageSession.current.id === askedIn;
    const settle = () => setDuplicating((now) => new Set([...now].filter((k) => k !== key)));
    setDuplicating((now) => new Set(now).add(key));
    setSharedError(null);
    callHost(() =>
      onSaveSharedFormula({
        name,
        expression: formula.expression,
        description: formula.description,
        aiContext: formula.aiContext,
        measure: definition,
        outputType: kind,
      }),
    )
      .then(() => {
        unstable_batchedUpdates(() => {
          settle();
          // Done, Manage closes.
          if (stillAsking()) closeManage();
        });
      })
      .catch((reason: unknown) => {
        unstable_batchedUpdates(() => {
          settle();
          if (!stillAsking()) return;
          // Taken meanwhile, by a formula the list does not have yet.
          setSharedError(
            isNameConflict(reason)
              ? t('formulaEditor.editor.errors.nameTaken', {
                  name,
                  interpolation: { escapeValue: false },
                })
              : reason instanceof Error
              ? reason.message
              : t('formulaEditor.editor.errors.duplicateFailed'),
          );
        });
      });
  }, [managedFormula, savedFormulas, onSaveSharedFormula, duplicating, closeManage, t]);

  const handleSubmitShared = useCallback(
    (details: SharedFormulaDetails) => {
      // Shared formulas turned off while the step was open: nothing can store it, so it stays open.
      if (!onSaveSharedFormula) {
        setSharedError(t(SAVE_FAILED));
        return;
      }
      const withMeasure: SharedFormulaDetails = {
        ...details,
        measure: outgoingMeasure() ?? undefined,
        // Stored as what it is, so it is listed where it was made.
        outputType,
      };
      setSharedBusy(true);
      setSharedError(null);
      setSharedNameError(null);
      callHost(() => onSaveSharedFormula(withMeasure))
        .then((saved) => {
          // A shared formula being created is done: the dialog closes.
          if (createEntry) {
            createEntry.onCreated();
            return;
          }
          // The formula is the shared formula from now on, as Fusion's own editor applies it: a
          // reference, so its edits reach the formula and its usage counts it. Undo takes it back.
          const oid = typeof saved === 'object' ? saved?.oid : undefined;
          const { measure } = withMeasure;
          const link =
            oid && measure
              ? sharedFormulaToken(
                  {
                    name: details.name,
                    expression: measure.expression,
                    // Named as the shared formula, as one the Formulas tab puts in.
                    measure: measureFactory.customFormula(
                      details.name,
                      measure.expression,
                      measure.context,
                      measure.getFormat(),
                      details.description,
                    ),
                    oid,
                  },
                  // A token under its name keeps what it reads, for Undo to give it back.
                  true,
                )
              : undefined;
          // One render, also on a host that mounts the editor on a legacy root, which batches only
          // inside React's own events (see `leaveEditSession`).
          unstable_batchedUpdates(() => {
            setSharedBusy(false);
            setSaveStep(false);
            if (!link) return;
            const { name, entry } = link;
            if (entry) setExternalContext((prev) => ({ ...prev, [name]: entry }));
            setExpression(`[${name}]`);
          });
        })
        .catch((reason: unknown) => {
          setSharedBusy(false);
          if (reason instanceof NameTakenError) setSharedNameError(reason.message);
          // The instance's own answer for a taken name, as a host passes its HTTP error on; without
          // a data source to name, the message names the formula only.
          else if (isNameConflict(reason)) {
            setSharedNameError(
              dataSource
                ? nameTakenMessage(details.name, getDataSourceName(dataSource))
                : t('formulaEditor.editor.errors.nameTaken', {
                    name: details.name,
                    interpolation: { escapeValue: false },
                  }),
            );
          } else setSharedError(reason instanceof Error ? reason.message : t(SAVE_FAILED));
        });
    },
    [
      outgoingMeasure,
      onSaveSharedFormula,
      createEntry,
      outputType,
      dataSource,
      sharedFormulaToken,
      t,
    ],
  );

  /** Edit shared formula's Save: the new definition, under the name and details the formula has. */
  const saveEditedFormula = useCallback(() => {
    // The details as the list has them now: a details save may have landed since the edit opened.
    const opened = editSession?.formula;
    const formula = opened && (savedFormulas.find((f) => sameSharedFormula(f, opened)) ?? opened);
    const submitted = outgoingMeasure();
    if (!formula?.oid || !submitted) return;
    // Turned off while Edit formula was open: nothing can store it, so it says so and stays open.
    if (!onUpdateSharedFormula) {
      setSharedError(t(SAVE_FAILED));
      return;
    }
    const { oid } = formula;
    setSharedBusy(true);
    setSharedError(null);
    callHost(() =>
      onUpdateSharedFormula(oid, {
        name: formula.name,
        expression,
        description: formula.description,
        aiContext: formula.aiContext,
        measure: submitted,
      }),
    )
      .then(() => {
        unstable_batchedUpdates(() => {
          setSharedBusy(false);
          leaveEditSession({
            definition: submitted,
            datatype: dataType,
            name: formula.name,
            description: formula.description,
          });
        });
      })
      .catch((reason: unknown) => {
        unstable_batchedUpdates(() => {
          setSharedBusy(false);
          setSharedError(failureMessage(reason, t(SAVE_FAILED)));
        });
      });
  }, [
    editSession,
    savedFormulas,
    outgoingMeasure,
    dataType,
    onUpdateSharedFormula,
    expression,
    leaveEditSession,
    t,
  ]);

  /**
   * Edit details' Save. No measure goes with it: only the name, description and AI context change,
   * and the stored definition — with the shared formulas it refers to — stays as it is.
   */
  const saveDetails = useCallback(
    (details: SharedFormulaDetails) => {
      const formula = managedFormula;
      if (!formula?.oid) return;
      // Turned off while Edit details was open: nothing can store them, so it says so and stays open.
      if (!onUpdateSharedFormula) {
        setSharedError(t(SAVE_FAILED));
        return;
      }
      const { oid } = formula;
      setSharedBusy(true);
      setSharedError(null);
      callHost(() =>
        onUpdateSharedFormula(oid, {
          name: details.name,
          expression: formula.expression,
          description: details.description,
          aiContext: details.aiContext,
        }),
      )
        .then(() => {
          // The user's formula is behind Manage, as it was when Save was pressed.
          const next = draftWithSavedFormula(
            { expression, columnFilters, aliasColumns, externalContext },
            formula,
            { name: details.name, description: details.description },
            hostColumns.map((column) => column.name),
          );
          unstable_batchedUpdates(() => {
            setSharedBusy(false);
            setDetailsOpen(false);
            setExpression(next.expression);
            setAliasColumns(next.aliasColumns);
            setExternalContext(next.externalContext);
            if (next.expression !== expression) setOwnHistory((epoch) => epoch + 1);
          });
        })
        .catch((reason: unknown) => {
          unstable_batchedUpdates(() => {
            setSharedBusy(false);
            setSharedError(failureMessage(reason, t(SAVE_FAILED)));
          });
        });
    },
    [
      managedFormula,
      onUpdateSharedFormula,
      expression,
      columnFilters,
      aliasColumns,
      externalContext,
      hostColumns,
      t,
    ],
  );

  /**
   * The Edit wizard's one Save: the new definition from its first step, under the name, description
   * and AI context from its second.
   */
  const saveEdit = useCallback(
    (details: SharedFormulaDetails) => {
      const formula = managedFormula;
      const submitted = outgoingMeasure();
      if (!formula?.oid || !submitted) return;
      // The server turned the formula down after Next: the details step has no other guard.
      if (serverDiagnostic) {
        setSharedError(serverDiagnostic.message);
        return;
      }
      // Turned off while the wizard was open: nothing can store it, so it says so and stays open.
      if (!onUpdateSharedFormula) {
        setSharedError(t(SAVE_FAILED));
        return;
      }
      const { oid } = formula;
      setSharedBusy(true);
      setSharedError(null);
      callHost(() =>
        onUpdateSharedFormula(oid, {
          name: details.name,
          expression,
          description: details.description,
          aiContext: details.aiContext,
          measure: submitted,
        }),
      )
        .then(() => {
          unstable_batchedUpdates(() => {
            setSharedBusy(false);
            leaveEditSession({
              definition: submitted,
              datatype: dataType,
              name: details.name,
              description: details.description,
            });
          });
        })
        .catch((reason: unknown) => {
          unstable_batchedUpdates(() => {
            setSharedBusy(false);
            setSharedError(failureMessage(reason, t(SAVE_FAILED)));
          });
        });
    },
    [
      managedFormula,
      outgoingMeasure,
      serverDiagnostic,
      dataType,
      onUpdateSharedFormula,
      expression,
      leaveEditSession,
      t,
    ],
  );

  const handleFormat = useCallback(() => {
    if (!decide) editorRef.current?.format();
  }, [decide]);

  const runGenerate = useCallback(() => {
    if (aiPrompt.trim()) ai.generate.run(aiPrompt.trim());
  }, [ai.generate, aiPrompt]);

  // --- derived view state ---
  const displayExpression =
    decide && ai.generate.suggestion ? ai.generate.suggestion.expression : expression;
  const statusKind: 'valid' | 'empty' | 'error' = isEmpty
    ? 'empty'
    : errorCount > 0
    ? 'error'
    : 'valid';
  const filterStepAttribute = filterStep
    ? (columnByName.get(filterStep.name)?.element as Attribute | undefined)
    : undefined;
  // What stands in for the editor's body, if anything: a step, Manage or Edit details. Edit shared formula
  // IS the body, on the shared formula.
  const filterShown = !saveStep && Boolean(filterStep && filterStepAttribute);
  const detailsShown = Boolean(managedFormula) && detailsOpen;
  const manageShown = Boolean(managedFormula) && !editSession && !detailsOpen;
  const bodyShown = !saveStep && !filterShown && !detailsShown && !manageShown;

  // Back on a formula — the user's own after a step or Manage, or the shared one Edit shared formula opens —
  // the keyboard is in it again. Manage and the steps take the focus themselves.
  const level = !bodyShown ? 'away' : editSession ? 'edit' : 'editor';
  const levelSeen = useRef(level);
  useEffect(() => {
    if (levelSeen.current === level) return;
    levelSeen.current = level;
    if (level !== 'away') editorRef.current?.focus();
  }, [level]);

  const catalogData = {
    catalog: shownCatalog,
    columns: hostColumns,
    savedFormulas: listedFormulas,
    // A calculated dimension reads every column row by row: nothing to aggregate.
    rawColumns: outputType === 'calculatedDimension',
    onInsertFunction: handleInsertFunction,
    onInsertColumn: handleInsertColumn,
    onInsertAggregated: handleInsertAggregated,
    onInsertShared: handleInsertSharedFormula,
    // One flow at a time: while a shared formula is being edited, no row offers Manage.
    onManageShared: editSession ? undefined : openManage,
    onHoverSharedRow: handleHoverSharedRow,
    activeSharedName: editSession?.formula.name,
  };

  const formulaCard = (
    <FormulaCard
      editorRef={editorRef}
      value={displayExpression}
      onChange={(v) => {
        if (decide) return;
        setExpression(v);
        // The card's own change keeps it open, on its token under the new name.
        if (ownChipChange.current) {
          ownChipChange.current = false;
          return;
        }
        // Typing moves and redraws the chips: a token's card would hang where its chip no longer is.
        cancelChipOpen();
        setChipTarget(null);
      }}
      onHistoryChange={setHistory}
      // Edit shared formula swaps the shared formula's text in, and back out: Undo stays on its side.
      historyKey={
        editSession
          ? `session:${editSession.formula.oid ?? editSession.formula.name}`
          : `own:${ownHistory}`
      }
      tokenFilters={columnFilters}
      onTokenFiltersChange={handleTokenFiltersChange}
      catalog={shownCatalog}
      validation={validation}
      columns={effectiveColumns}
      columnsWithFilters={columnsWithFilters}
      filterTexts={filterTexts}
      onChipClick={handleChipClick}
      onChipHover={hoverChipCard}
      onChipHoverEnd={chipGroupLeave}
      otherCardOpen={Boolean(chipTarget)}
      suggestions={suggestions}
      onPaste={handlePaste}
      placeholder={
        outputType === 'calculatedDimension'
          ? // The example is formula syntax: it stays as it is in every language.
            t('formulaEditor.editor.placeholder.calculatedDimension', {
              example: "CASE WHEN [Age] < 18 THEN 'Minor' ELSE 'Adult' END",
              interpolation: { escapeValue: false },
            })
          : t('formulaEditor.editor.placeholder.measure')
      }
      decide={decide}
      isGenerating={ai.generate.busy}
      canUndo={history.canUndo}
      canRedo={history.canRedo}
      onUndo={() => editorRef.current?.undo()}
      onRedo={() => editorRef.current?.redo()}
      onFormat={handleFormat}
      onAccept={ai.generate.accept}
      onReject={ai.generate.dismiss}
      statusKind={statusKind}
      errorCount={errorCount}
      errorMessage={errorMessage}
      isValidating={isValidating}
      explainEnabled={ai.canExplain}
      explain={{
        active: explainActive,
        busy: ai.explain.busy,
        result: ai.explain.result,
        error: ai.explain.error,
        onToggle: () => (explainActive ? ai.explain.dismiss() : ai.explain.run()),
        onClose: ai.explain.dismiss,
      }}
    />
  );

  const leftColumn = (
    <LeftColumn>
      {formulaCard}

      <PreviewSplitter onResize={setPreviewHeight} />
      <ResultsPreview
        dataSource={dataSource}
        measure={measure}
        attribute={valuesAttribute}
        hasErrors={errorCount > 0}
        isEmpty={isEmpty}
        settled={previewSettled}
        dimmed={decide}
        height={previewHeight ?? undefined}
      />

      {ai.canGenerate && (
        <AiPromptBar
          value={aiPrompt}
          onChange={setAiPrompt}
          onGenerate={runGenerate}
          busy={ai.generate.busy}
          error={ai.generate.error}
          decide={decide}
          onStop={ai.generate.dismiss}
          onRetry={runGenerate}
        />
      )}
    </LeftColumn>
  );

  const popovers = (
    <>
      {chipTarget && (
        <FieldChipPopover
          // One card a token: a new aggregation renames the token but keeps its card.
          key={chipTarget.from}
          name={chipTarget.name}
          column={columnByName.get(chipTarget.name)}
          anchorEl={chipTarget.element}
          hasFilter={Boolean(columnFilters[chipTarget.name])}
          filterText={filterTexts[chipTarget.name]}
          allowFilter={outputType !== 'calculatedDimension'}
          allowAggregation={outputType !== 'calculatedDimension'}
          description={chipSharedFormula?.description}
          onChangeAggregation={handleChangeAggregation}
          onFlatten={handleFlatten}
          onManage={
            chipSharedFormula?.oid && !editSession
              ? () => {
                  openManage(chipSharedFormula);
                  setChipTarget(null);
                }
              : undefined
          }
          onMouseEnter={chipGroupEnter}
          onMouseLeave={chipGroupLeave}
          onRename={handleRename}
          onOpenFilterEditor={() => {
            setFilterStep(chipTarget);
            setChipTarget(null);
          }}
          onClearFilter={() => {
            handleFilterChange(chipTarget.name, null);
            setChipTarget(null);
          }}
          onClose={() => setChipTarget(null)}
          onReturnFocus={() => editorRef.current?.focus()}
        />
      )}
    </>
  );

  // The hovered row's formula as the list has it now: after an update, the copy the row handed over
  // on hover is out of date. Only while the rail is in view.
  const tooltipFormula =
    hoveredShared && bodyShown
      ? savedFormulas.find((formula) => sameSharedFormula(formula, hoveredShared.formula))
      : undefined;

  // A save in flight holds the save step too (see `leaveFlow`).
  const closeSaveStep = () => {
    if (!sharedBusy) setSaveStep(false);
  };

  // Escape goes one level up: what shows over the formula first, then a step, an edit flow, Manage,
  // and at the editor's own level the popup the host opened it from — or, with none, the dialog
  // itself. Menus and popovers close on it themselves, before it gets here. A formula opened over
  // this level takes the keys while it is open.
  useDialogKeys(
    keysRef,
    () => {
      if (chipTarget) setChipTarget(null);
      else if (tooltipFormula) sharedHover.close();
      else if (decide || ai.generate.busy) ai.generate.dismiss();
      else if (saveStep) closeSaveStep();
      else if (rankedBy) setRankedBy(null);
      else if (filterStep) setFilterStep(null);
      else if (editSession?.wizard && detailsOpen) closeDetails();
      else if (editSession || detailsOpen) leaveFlow();
      else if (manageFor) closeManage();
      else (onBack ?? onCancel)?.();
    },
    // The Delete dialog keeps the keys to itself while it is open.
    !rankingFormula && !deleteOpen,
  );

  const flowName = managedFormula?.name ?? editSession?.formula.name ?? '';
  // Leaving a filter leaves what was opened over it, too.
  const closeFilterStep = () =>
    unstable_batchedUpdates(() => {
      setRankingFormula(null);
      setRankedBy(null);
      setFilterStep(null);
    });
  const closeRankedBy = () =>
    unstable_batchedUpdates(() => {
      setRankingFormula(null);
      setRankedBy(null);
    });
  const closeRankingFormula = () => setRankingFormula(null);
  // × closes the editor and every level in it.
  const closeEditor = nesting ? nesting.onClose : onCancel;
  // The levels above this one's own: the popup the host opened the editor from — pressing it is the
  // host's Back, from any level — or the levels a formula for Ranked by sits on.
  const above: TitleCrumb[] =
    nesting?.crumbs ?? (origin && onBack ? [{ label: origin, onSelect: onBack }] : []);
  // How far an edit reaches, once the references are known.
  const reach = usageLoading ? '' : describeReach(usage);
  const canEditShared = Boolean(onUpdateSharedFormula && managedFormula?.oid) && mayEdit;
  // Every level below the editor's own reads as a path with a Back: a step returns to the formula
  // it opened from, an edit flow to Manage, Manage to the user's own formula. Each crumb goes
  // straight to its level, closing the ones after it at once, as Back does one at a time.
  // A crumb waits for a save in flight, as Back does (see `leaveFlow`).
  // The formula the levels below it open from, as a crumb: New formula while one is created — an
  // editor opened empty, as the host's Create New Formula, the Formulas page's and Ranked by's own
  // Create new formula are — else Your formula. Never read off a heading: it can be in any language,
  // or Manage's formula name, and a formula opened with a definition is one that exists.
  const isNewFormula = !manageRoot && !defaultExpression.trim();
  const toFormula: TitleCrumb = {
    root: true,
    label: t(isNewFormula ? NEW_FORMULA_CRUMB : FORMULA_CRUMB),
    onSelect: () => {
      if (sharedBusy) return;
      unstable_batchedUpdates(() => {
        setSaveStep(false);
        closeFilterStep();
        leaveFlow();
        closeManage();
      });
    },
  };
  const toManage: TitleCrumb = {
    label: flowName,
    name: true,
    onSelect: () => {
      if (sharedBusy) return;
      unstable_batchedUpdates(() => {
        closeFilterStep();
        leaveFlow();
      });
    },
  };
  // Manage as the dialog's root has no formula of the user's above it.
  const aboveManage = manageRoot ? [] : [toFormula];
  // The levels above a token's filter: the formula it filters, which an edit session reads as a
  // path of its own.
  const aboveFilter: TitleCrumb[] = editSession
    ? [...aboveManage, toManage, { label: t(EDIT_FORMULA), onSelect: closeFilterStep }]
    : [toFormula];
  const filterLabel = filterStep
    ? t('formulaEditor.editor.levels.filter', {
        name: filterStep.name.replace(/_/g, ' '),
        interpolation: { escapeValue: false },
      })
    : '';
  const filterCrumb: TitleCrumb | undefined = filterStep
    ? { label: filterLabel, onSelect: closeRankedBy }
    : undefined;
  // Manage's Edit is a flow of two steps under the formula's name: its definition, then its details.
  const wizardShown = Boolean(editSession?.wizard) && (bodyShown || detailsShown);
  const editSteps: FlowStep[] | undefined = wizardShown
    ? [
        {
          label: t(EDIT_FORMULA),
          current: !detailsShown,
          onSelect: detailsShown ? closeDetails : undefined,
        },
        { label: t(EDIT_DETAILS), current: detailsShown },
      ]
    : undefined;
  let barTitle = heading;
  let path: DialogTitleBarProps['path'];
  if (saveStep) {
    // Creating a formula, saving it is the flow's last step, named for what it asks.
    barTitle = t(createEntry ? CREATE_SAVE_STEP : SAVE_STEP);
    path = {
      crumbs: [toFormula],
      backLabel: t('formulaEditor.editor.titleBar.backToFormula'),
      onBack: closeSaveStep,
    };
  } else if (filterShown && rankedBy && filterCrumb) {
    barTitle = t(RANK_BY);
    path = {
      crumbs: [...aboveFilter, filterCrumb],
      backLabel: backTo(t, filterCrumb.label),
      onBack: closeRankedBy,
    };
  } else if (filterShown && filterStep) {
    barTitle = filterLabel;
    path = {
      crumbs: aboveFilter,
      backLabel: t('formulaEditor.editor.titleBar.backToFormula'),
      onBack: closeFilterStep,
    };
  } else if (detailsShown && editSession?.wizard) {
    barTitle = t(EDIT_DETAILS);
    path = {
      crumbs: [...aboveManage, toManage],
      backLabel: backTo(t, t(EDIT_FORMULA)),
      onBack: closeDetails,
    };
  } else if (detailsShown || editSession) {
    barTitle = t(detailsShown ? EDIT_DETAILS : EDIT_FORMULA);
    path = {
      crumbs: [...aboveManage, toManage],
      backLabel: backTo(t, flowName),
      onBack: leaveFlow,
    };
  } else if (manageShown) {
    barTitle = flowName;
    path = manageRoot
      ? undefined
      : {
          crumbs: [toFormula],
          backLabel: t('formulaEditor.editor.titleBar.backToYourFormula'),
          onBack: closeManage,
        };
  }
  // Creating a formula, the title bar reads the flow and its steps instead of a path: Setup, done,
  // goes back to it (the host's Back); the formula, done once its details are open, goes back to it.
  // Setup, the host's Back, ends the editor: it waits for a save in flight, as the crumbs do.
  const toSetup =
    onBack &&
    (() => {
      if (!sharedBusy) onBack();
    });
  const createSteps: FlowStep[] | undefined =
    createEntry && (!path || saveStep)
      ? [
          { label: origin ?? t('formulaEditor.editor.levels.setup'), onSelect: toSetup },
          {
            label: heading,
            current: !saveStep,
            onSelect: saveStep ? toFormula.onSelect : undefined,
          },
          { label: t(CREATE_SAVE_STEP), current: saveStep },
        ]
      : undefined;
  // The dialog is named after the level on top: this one, until a formula opens over it.
  useLayoutEffect(() => {
    if (!rankingFormula) onTitle(barTitle);
  }, [rankingFormula, barTitle, onTitle]);

  const filterColumn = filterStep ? columnByName.get(filterStep.name) : undefined;
  const frameContent = (
    <>
      <DialogTitleBar
        // The edit wizard's steps follow the formula's crumb, which names the flow already.
        title={createSteps ? t(CREATE_FLOW) : editSteps ? '' : barTitle}
        size={size}
        onToggleSize={onToggleSize}
        above={createSteps ? [] : above}
        onBack={onBack}
        onClose={closeEditor}
        // The steps stand for the path while creating; Back stays.
        path={createSteps && path ? { ...path, crumbs: [] } : path}
        steps={createSteps ?? editSteps}
        backLabel={createSteps && origin ? backTo(t, origin) : undefined}
      />

      {/* Hidden rather than unmounted while something stands in for it, so Back finds the formula,
          its undo history and the rail exactly as they were. */}
      <ViewRoot
        $hidden={!bodyShown}
        data-testid={
          editSession
            ? 'csdk-formula-editor-edit-view'
            : createEntry
            ? 'csdk-formula-editor-create-view'
            : 'csdk-formula-editor-editor-view'
        }
      >
        <Body $hidden={!bodyShown}>
          {leftColumn}
          <CatalogSidePanel
            data={catalogData}
            dimmed={decide}
            compact={size === 'small'}
            shared={sharedFormulasOn}
            tab={railTab}
            onTabChange={setRailTab}
            onWidth={rememberRailWidth}
          />
        </Body>

        {bodyShown && editSession && sharedError && <SaveError message={sharedError} />}
        <Footer $hidden={!bodyShown}>
          {editSession && (
            <>
              <ReachNote text={reach} />
              <SecondaryButton
                type="button"
                onClick={leaveFlow}
                data-testid="csdk-formula-editor-cancel-button"
              >
                {t(CANCEL)}
              </SecondaryButton>
              <PrimaryButton
                type="button"
                disabled={!canSubmit || decide || sharedBusy}
                onClick={editSession.wizard ? openDetails : saveEditedFormula}
                data-testid={
                  editSession.wizard
                    ? 'csdk-formula-editor-next-button'
                    : 'csdk-formula-editor-save-button'
                }
              >
                {t(
                  editSession.wizard
                    ? NEXT
                    : sharedBusy
                    ? 'formulaEditor.common.saving'
                    : 'formulaEditor.common.save',
                )}
              </PrimaryButton>
            </>
          )}
          {!editSession && createEntry && (
            <>
              <Spacer />
              <SecondaryButton
                type="button"
                onClick={onBack}
                data-testid="csdk-formula-editor-back-button"
              >
                {t(BACK)}
              </SecondaryButton>
              <PrimaryButton
                type="button"
                disabled={!canSubmit || decide}
                onClick={openSaveShared}
                data-testid="csdk-formula-editor-next-button"
              >
                {t(NEXT)}
              </PrimaryButton>
            </>
          )}
          {!editSession && !createEntry && (
            <>
              <Spacer />
              {onSaveSharedFormula && (
                <LinkButton
                  type="button"
                  $enabled={canSubmit}
                  disabled={!canSubmit || decide}
                  onClick={openSaveShared}
                  data-testid="csdk-formula-editor-save-shared-button"
                >
                  <SaveIcon size={16} color={T.iconPrimary} />
                  {t(SAVE_STEP)}
                </LinkButton>
              )}
              <PrimaryButton
                type="button"
                disabled={!canSubmit || decide}
                onClick={handleSubmit}
                data-testid="csdk-formula-editor-apply-button"
              >
                {t('formulaEditor.common.apply')}
              </PrimaryButton>
            </>
          )}
        </Footer>
      </ViewRoot>
      {saveStep && (
        <SharedFormulaStep
          expression={expression}
          defaultName={title.trim() || aiPrompt.trim()}
          busy={sharedBusy}
          error={sharedError}
          nameError={sharedNameError}
          compact={size === 'small'}
          onSubmit={handleSubmitShared}
          onBack={closeSaveStep}
        />
      )}
      {filterShown && filterStep && filterStepAttribute && (
        <FilterStep
          name={filterStep.name}
          source={{
            dataSource: filterStepAttribute.dataSource?.title,
            table: filterColumn?.table,
            column: filterColumn?.originalName ?? filterStep.name,
            type: filterColumn?.type ?? 'text',
          }}
          filter={columnFilters[filterStep.name] ?? filterFactory.members(filterStepAttribute, [])}
          dataSource={dataSource}
          hidden={Boolean(rankedBy)}
          // Ranked by opens its own level, a formula ranked by now shown over the fields there.
          onOpenRankedBy={setRankedBy}
          onApply={(filter) => {
            applyOccurrenceFilter(filterStep, filter);
            closeFilterStep();
          }}
          onBack={closeFilterStep}
        />
      )}
      {filterShown && filterStep && rankedBy && (
        <RankedByStep
          name={filterStep.name}
          dataSources={rankedBy.dataSources}
          current={rankedBy.current}
          onPick={pickRanking}
          onCreateFormula={() => setRankingFormula({})}
          onEditFormula={(measure) => setRankingFormula({ measure })}
          onBack={closeRankedBy}
          hidden={Boolean(rankingFormula)}
        />
      )}
      {manageShown && managedFormula && managedDraft && (
        <SharedFormulaManage
          formula={managedFormula}
          expression={managedDraft.expression}
          catalog={shownCatalog}
          columns={managedColumns}
          columnsWithFilters={managedFiltered}
          dataSource={dataSource}
          usage={usage}
          usageLoading={usageLoading}
          dashboardHref={dashboardHref}
          compact={size === 'small'}
          railWidth={railWidth}
          onEditFormula={canEditShared ? () => startEditSession(managedFormula) : undefined}
          onEditDetails={canEditShared ? openDetails : undefined}
          onEdit={canEditShared ? () => startEditSession(managedFormula, true) : undefined}
          // Not while a shared formula is created: its host takes every save for the new
          // formula, so a copy would end the flow and lose it.
          onDuplicate={
            onSaveSharedFormula && managedFormula.measure && !createEntry
              ? handleDuplicate
              : undefined
          }
          duplicateBusy={duplicating.has(duplicateKey(managedFormula))}
          onDelete={
            onDeleteSharedFormula && managedFormula.oid && mayDelete
              ? () => setDeleteOpen(true)
              : undefined
          }
          deleteOpen={deleteOpen}
          error={sharedError}
        />
      )}
      {detailsShown && managedFormula && (
        <SharedFormulaStep
          key={managedFormula.oid ?? managedFormula.name}
          // The wizard saves the formula as its first step left it, so that is the one shown.
          expression={editSession?.wizard ? expression : managedFormula.expression}
          formula={
            editSession?.wizard && wizardDetails
              ? { ...managedFormula, ...wizardDetails }
              : managedFormula
          }
          onDraftChange={editSession?.wizard ? setWizardDetails : undefined}
          busy={sharedBusy}
          error={sharedError}
          reach={reach}
          backLabel={t(editSession?.wizard ? BACK : CANCEL)}
          backAction={editSession?.wizard ? 'back' : 'cancel'}
          compact={size === 'small'}
          onSubmit={editSession?.wizard ? saveEdit : saveDetails}
          onBack={editSession?.wizard ? closeDetails : leaveFlow}
        />
      )}
    </>
  );

  const popoverLayer = (
    <>
      {popovers}
      {tooltipFormula && hoveredShared && (
        <SharedFormulaTooltip
          // A new card per formula: a loader still held for the last one does not cover this one's count.
          key={tooltipFormula.oid ?? tooltipFormula.name}
          formula={tooltipFormula}
          anchor={hoveredShared.anchor}
          dashboardHref={dashboardHref}
          onMouseEnter={sharedHover.hold}
          onMouseLeave={sharedHover.closeSoon}
          onManage={
            !editSession && tooltipFormula.oid ? () => openManage(tooltipFormula) : undefined
          }
        />
      )}
      {/* Manage's Used in has loaded the usage already: the dialog says it at once. */}
      {deleteOpen && managedFormula?.oid && (
        <DeleteDialog
          formula={{ oid: managedFormula.oid, name: managedFormula.name }}
          usage={usage}
          isLoading={usageLoading}
          onDelete={handleDelete}
          onClose={() => setDeleteOpen(false)}
        />
      )}
    </>
  );

  return (
    <>
      {/* Hidden rather than unmounted while a formula for Ranked by is open over it, so Back finds
          the filter and its half-made ranking as they were. */}
      <LevelView $hidden={Boolean(rankingFormula)}>
        {frameContent}
        {popoverLayer}
      </LevelView>
      {rankingFormula && filterCrumb && (
        <FormulaLevel
          dataSource={dataSource}
          columns={columns}
          catalog={hostCatalog}
          savedFormulas={savedFormulas}
          serverValidation={serverValidation}
          config={config}
          enableAi={enableAi}
          onRequestAiFormula={onRequestAiFormula}
          onExplainFormula={onExplainFormula}
          onSaveSharedFormula={onSaveSharedFormula}
          onUpdateSharedFormula={onUpdateSharedFormula}
          onDeleteSharedFormula={deleteFromAbove}
          size={size}
          onToggleSize={onToggleSize}
          heading={t(rankingFormula.measure ? EDIT_FORMULA : CREATE_NEW_FORMULA)}
          {...(rankingFormula.measure && measureDefaults(rankingFormula.measure))}
          // Named by what it says, which is how the Ranked by field shows it.
          onSubmit={(measure, draft) =>
            pickRanking(
              measureFactory.customFormula(
                draft.expression.trim(),
                measure.expression,
                measure.context,
              ),
            )
          }
          onCancel={closeRankingFormula}
          onBack={closeRankingFormula}
          keysRef={keysRef}
          onTitle={onTitle}
          nesting={{
            crumbs: [
              ...above,
              ...aboveFilter,
              filterCrumb,
              { label: t(RANK_BY), onSelect: closeRankingFormula },
            ],
            onClose: closeEditor,
          }}
        />
      )}
    </>
  );
}

FormulaLevel.displayName = 'FormulaLevel';

/**
 * Formula editor modal (Sisense DS "Formula Editor States" design): the frame every level of the
 * editor opens in — see {@link FormulaLevel} — over a backdrop, at `smallBox` while small and over
 * `inset` while large. The value maps to an sdk-data `CalculatedMeasure`; AI generation streams a
 * suggestion the user accepts or rejects, Explain opens a row above the validation footer, and a
 * chip filter scopes one field.
 *
 * @param props - The editor's props.
 * @returns The dialog and its popovers over a backdrop, or `null` while `open` is false.
 */
function FormulaEditorDialog(props: FormulaEditorProps & DialogSizing & DialogEntry) {
  const { t } = useEditorTranslation();
  const {
    size,
    smallBox,
    inset,
    backdropColor = DEFAULT_BACKDROP_COLOR,
    heading = t(DEFAULT_HEADING),
    open = true,
    onCancel,
  } = props;
  // The dialog's name: the title of the level on top.
  const [title, setTitle] = useState(heading);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const themeVars = useFormulaEditorThemeVars();

  // Everything that floats over the dialog stays inside its frame, 8px in, and opens above every
  // section of it: the editor's own popovers sit beside the dialog, CodeMirror's tooltips and the
  // steps' dropdowns render into the layer over it.
  const panelRef = useRef<HTMLDivElement | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);
  const popupFrame = useMemo<PopupFrame>(
    () => ({ getBounds: () => boundsOf(panelRef.current), getLayer: () => layerRef.current }),
    [],
  );
  const popperFrame = useMemo<PopperFrame>(
    () => ({
      container: () => layerRef.current,
      boundary: () => panelRef.current,
      padding: FRAME_EDGE,
    }),
    [],
  );

  if (!open) return null;

  // The dialog closes on a direct backdrop press only: a press bubbling up from a nested popover —
  // chip card, filter editor — must not tear the modal down.
  return (
    <PopupFrameContext.Provider value={popupFrame}>
      <PopperFrameContext.Provider value={popperFrame}>
        <Overlay
          ref={overlayRef}
          style={{ background: backdropColor, ...themeVars }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onCancel?.();
          }}
        >
          <DialogPanel
            ref={panelRef}
            style={panelPlacement(size, inset, smallBox)}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            data-testid="csdk-formula-editor-root"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <FormulaLevel {...props} keysRef={overlayRef} onTitle={setTitle} />
          </DialogPanel>
          <PopupLayer ref={layerRef} />
        </Overlay>
      </PopperFrameContext.Provider>
    </PopupFrameContext.Provider>
  );
}

FormulaEditorDialog.displayName = 'FormulaEditorDialog';

/**
 * The dialog as it appears before the host's data has arrived: real chrome, real layout, placed
 * exactly where the loaded dialog will be, with a placeholder body. Deliberately a SEPARATE
 * component from {@link FormulaEditorDialog} — the editor is uncontrolled, so it must not mount
 * until its `columns` are final or it would seed its context from an empty column set.
 *
 * @param props - The subset of the editor's props the placeholder needs: its size and where it is
 *   placed (`smallBox`, `inset`, `backdropColor`), its `heading` and `origin`, the `onBack` /
 *   `onCancel` controls of its title bar and footer, and `bare` for a dialog with no footer.
 * @returns The placeholder dialog over its backdrop.
 */
function FormulaEditorLoadingDialog(
  props: Pick<
    FormulaEditorProps,
    'smallBox' | 'inset' | 'backdropColor' | 'heading' | 'onBack' | 'origin' | 'onCancel'
  > &
    DialogSizing & { bare?: boolean; create?: boolean },
) {
  const { t } = useEditorTranslation();
  const {
    size,
    onToggleSize,
    smallBox,
    inset,
    backdropColor = DEFAULT_BACKDROP_COLOR,
    heading = t(DEFAULT_HEADING),
    onBack,
    origin,
    onCancel,
    bare = false,
    create = false,
  } = props;

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const themeVars = useFormulaEditorThemeVars();
  useDialogKeys(overlayRef, () => (onBack ?? onCancel)?.());

  const dialog = (
    <DialogPanel
      style={panelPlacement(size, inset, smallBox)}
      role="dialog"
      aria-modal="true"
      aria-label={heading}
      data-testid="csdk-formula-editor-loading-view"
    >
      <DialogTitleBar
        title={heading}
        size={size}
        onToggleSize={onToggleSize}
        above={origin && onBack ? [{ label: origin, onSelect: onBack }] : []}
        onBack={onBack}
        onClose={onCancel}
      />

      <LoadingBody>
        <Spinner role="status" aria-label={t('formulaEditor.editor.loading')} />
      </LoadingBody>

      {!bare && (
        <Footer>
          <Spacer />
          {create ? (
            <SecondaryButton
              type="button"
              onClick={onBack}
              data-testid="csdk-formula-editor-back-button"
            >
              {t(BACK)}
            </SecondaryButton>
          ) : (
            onCancel && (
              <SecondaryButton
                type="button"
                onClick={onCancel}
                data-testid="csdk-formula-editor-cancel-button"
              >
                {t(CANCEL)}
              </SecondaryButton>
            )
          )}
          <PrimaryButton
            type="button"
            disabled
            data-testid={
              create ? 'csdk-formula-editor-next-button' : 'csdk-formula-editor-ok-button'
            }
          >
            {t(create ? NEXT : 'formulaEditor.common.ok')}
          </PrimaryButton>
        </Footer>
      )}
    </DialogPanel>
  );

  return (
    <Overlay ref={overlayRef} style={{ background: backdropColor, ...themeVars }}>
      {dialog}
    </Overlay>
  );
}

/** Props of {@link StepDialog}. */
interface StepDialogProps {
  /** The title bar's title, and the dialog's name: the flow's, `Create formula`. */
  title: string;
  /** The flow's steps, after the title: `Setup › Formula › Details`. */
  steps?: FlowStep[];
  /** The dialog's distances from the viewport's edges. */
  inset?: FormulaEditorInset;
  /** Color of the backdrop behind the dialog. */
  backdropColor?: string;
  /** × , `Escape` and a press on the backdrop. */
  onClose: () => void;
  /** The step: its body and its footer. */
  children: ReactNode;
}

/**
 * The editor's frame, large, with one step in it and no formula: Create formula, before there is
 * a data source to open the editor on. Its title bar has the title and Close alone.
 *
 * @param props - The title, where the dialog sits, Close and the step.
 * @returns The dialog over its backdrop.
 */
export function StepDialog(props: StepDialogProps) {
  const { title, steps, inset, backdropColor = DEFAULT_BACKDROP_COLOR, onClose, children } = props;
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  // The host's look and feel, as the editor's own dialogs carry it.
  const themeVars = useFormulaEditorThemeVars();
  useDialogKeys(overlayRef, onClose);
  // The step's own field may take the focus first (its effects run first); otherwise the panel
  // does, so Tab and a screen reader start in the dialog, not on the page's opener under it.
  useEffect(() => {
    if (!panelRef.current?.contains(document.activeElement)) panelRef.current?.focus();
  }, []);
  return (
    <Overlay
      ref={overlayRef}
      style={{ background: backdropColor, ...themeVars }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <StepDialogPanel
        ref={panelRef}
        tabIndex={-1}
        style={panelPlacement('large', inset)}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <DialogTitleBar title={title} size="large" above={[]} steps={steps} onClose={onClose} />
        {children}
      </StepDialogPanel>
    </Overlay>
  );
}

/**
 * The open editor. Owns the size while the host leaves it uncontrolled, so the switch from the
 * loading placeholder to the editor keeps it, and every opening starts at `defaultSize` again.
 *
 * @param props - The editor's props, and where it opens.
 * @returns The placeholder while `loading`, then the editor.
 */
export function OpenFormulaEditor(props: FormulaEditorProps & DialogEntry) {
  const { t } = useEditorTranslation();
  const { size: hostSize, defaultSize = 'small', onSizeChange } = props;
  const [ownSize, setOwnSize] = useState<FormulaEditorSize>(defaultSize);
  const size = hostSize ?? ownSize;
  // A host that sets `size` without listening for changes has fixed it.
  const onToggleSize =
    hostSize !== undefined && !onSizeChange
      ? undefined
      : () => {
          const next = size === 'small' ? 'large' : 'small';
          setOwnSize(next);
          onSizeChange?.(next);
        };

  // A formula that already has an expression is edited; an empty one is still being written.
  const heading =
    props.heading ?? t(props.defaultExpression?.trim() ? EDIT_FORMULA : DEFAULT_HEADING);

  if (props.loading) {
    return (
      <FormulaEditorLoadingDialog
        size={size}
        onToggleSize={onToggleSize}
        smallBox={props.smallBox}
        inset={props.inset}
        backdropColor={props.backdropColor}
        heading={heading}
        onBack={props.onBack}
        origin={props.origin}
        onCancel={props.onCancel}
        // Manage has no OK or Cancel to stand in for.
        bare={Boolean(props.manageRoot)}
        create={Boolean(props.createEntry)}
      />
    );
  }
  return (
    <FormulaEditorDialog {...props} heading={heading} size={size} onToggleSize={onToggleSize} />
  );
}

/**
 * Formula editor dialog, at one of two sizes with the same layout. Shows a placeholder immediately
 * while `loading`, then the editor proper — see {@link FormulaEditorDialog} for the editor itself.
 *
 * @param props - The editor's props.
 * @returns The placeholder while `loading`, then the editor, or `null` when `open` is false.
 * @sisenseInternal
 */
export function FormulaEditor(props: FormulaEditorProps) {
  if (props.open === false) return null;
  return <OpenFormulaEditor {...props} />;
}

FormulaEditor.displayName = 'FormulaEditor';

const Spinner = styled.div`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid ${T.borderSubtle};
  border-top-color: ${T.brand};
  animation: ${spin} 0.7s linear infinite;
`;

/** The design system's scrim, behind the dialog unless the host picks another `backdropColor`. */
const DEFAULT_BACKDROP_COLOR = T.scrim;
/**
 * Backdrop + centering layer: presses outside the dialog land here instead of on the page. On MUI's
 * modal layer, above the page's docked side panels (an AI assistant) and floating launchers. Its
 * colour is the host's `backdropColor`, inline.
 */
const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1300;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
`;

/**
 * The layer above every section of the dialog that CodeMirror's tooltips and the filter step's
 * dropdowns render into, so no section can cut them off or cover them. It takes no presses itself;
 * what renders into it does.
 */
const PopupLayer = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1400;
  pointer-events: none;

  & > * {
    pointer-events: auto;
  }
`;

/** The dialog's look; where it sits is `panelPlacement`. */
const DialogPanel = styled.div`
  display: flex;
  flex-direction: column;
  background: ${T.bgRaised};
  border-radius: ${T.radiusModal};
  overflow: hidden;
  /* The floating elevation sets the dialog apart even over a transparent backdrop. */
  box-shadow: ${T.shadowFloating};
`;
// Focused only to hold the focus inside the dialog until a field takes it: no ring around it all.
const StepDialogPanel = styled(DialogPanel)`
  &:focus {
    outline: none;
  }
`;
const TitleBar = styled.div`
  flex: none;
  height: 48px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 12px 0 16px;
  background: ${T.bgRaised};
  border-bottom: 1px solid ${T.borderDefault};
`;
const TitleIconButton = styled.button`
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: ${T.radiusS};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  &:hover {
    background: ${BUTTON_HOVER_TINT};
  }
`;
/** Pulled left by the icon's inset, so the arrow lines up with the title text of other levels. */
const BackButton = styled(TitleButton)`
  margin-left: -6px;
  flex: none;
`;
const TitleDivider = styled.div`
  width: 1px;
  height: 18px;
  margin: 0 2px;
  background: ${T.borderDefault};
`;
const Spacer = styled.div`
  flex: 1;
`;
// One level's rows of the frame, or hidden while a formula for Ranked by is open over it.
const LevelView = styled.div<{ $hidden: boolean }>`
  display: ${({ $hidden }) => ($hidden ? 'none' : 'contents')};
`;
// Hidden rather than unmounted while a step is open (see the dialog).
const Body = styled.div<{ $hidden?: boolean }>`
  flex: 1;
  display: flex;
  min-height: 0;
  min-width: 0;
  ${({ $hidden }) => $hidden && 'display: none;'}
`;
const LoadingBody = styled(Body)`
  align-items: center;
  justify-content: center;
`;
const LeftColumn = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 6px;
  background: ${T.bgSecondary};
  min-width: 0;
  min-height: 0;
  overflow: hidden;
`;
const Footer = styled.div<{ $hidden?: boolean }>`
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  /* Both footers hold 28px buttons; pinning the height keeps the dialog from changing size on the
     way into an edit session. */
  min-height: 52px;
  box-sizing: border-box;
  /* The title bar's inset, so the footer's first item starts where the title does. */
  padding: 10px 16px;
  background: ${T.bgRaised};
  border-top: 1px solid ${T.borderDefault};
  ${({ $hidden }) => $hidden && 'display: none;'}
`;
// Looks enabled whenever the formula can be saved, even while an AI suggestion holds the button.
// A text button: no fill, ink text, the footer buttons' height; only its hover tints it.
const LinkButton = styled.button<{ $enabled: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 16px;
  border: none;
  background: transparent;
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.textPrimary};
  opacity: ${({ $enabled }) => ($enabled ? 1 : 0.5)};
  cursor: ${({ $enabled }) => ($enabled ? 'pointer' : 'not-allowed')};
  &:hover:enabled {
    background: ${T.borderSubtle};
  }
`;
const SecondaryButton = styled.button`
  height: 28px;
  padding: 0 16px;
  border: none;
  background: ${T.secondaryFill};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.secondaryText};
  cursor: pointer;
`;
const PrimaryButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 16px;
  border: none;
  background: ${T.brand};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.brandText};
  opacity: 1;
  cursor: pointer;
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;
