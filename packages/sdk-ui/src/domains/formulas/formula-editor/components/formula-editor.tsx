/* eslint-disable i18next/no-literal-string -- design impl: user-facing strings pending i18n wiring */
import {
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { unstable_batchedUpdates } from 'react-dom';

import styled from '@emotion/styled';
import {
  type Attribute,
  type Filter,
  filterFactory,
  type Measure,
  measureFactory,
} from '@sisense/sdk-data';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

import type { AnchorRect } from '../core/anchor-position';
import { validateFormula } from '../core/client-validation';
import {
  type AggregationOption,
  ALL_ITEMS,
  defaultAggregationFor,
  withMergedFlag,
} from '../core/column-aggregations';
import { formatFormula } from '../core/format-formula';
import {
  buildContext,
  draftToMeasure,
  extractTokenNames,
  liftFieldScopedFilters,
} from '../core/formula-draft';
import {
  bindToken,
  definitionOf,
  describeElement,
  flattenToken,
  isSharedFormulaElement,
  optionFromElement,
  uniqueName,
} from '../core/formula-token';
import { describeBlastRadius } from '../core/formula-usage';
import { defaultFunctionCatalog, filterCatalogForOutputType } from '../core/function-catalog';
import {
  referenceSharedFormula,
  referenceSharedFormulas,
  refersToSharedFormula,
  sharedFormulaOidOf,
} from '../core/shared-formula-reference';
import { type CodeEditorHandle } from '../engine/code-editor';
import { useDialogKeys } from '../hooks/use-dialog-keys';
import { useFormulaAiController } from '../hooks/use-formula-ai-controller';
import { useFormulaUsage } from '../hooks/use-formula-usage';
import { HOVER_OPEN_DELAY, useHoverIntent } from '../hooks/use-hover-intent';
import { useServerValidation } from '../hooks/use-server-validation';
import { tokens as T } from '../tokens';
import type {
  FormulaColumn,
  FormulaDraft,
  FormulaEditorBox,
  FormulaEditorInset,
  FormulaEditorProps,
  FormulaEditorSize,
  SharedFormula,
  SharedFormulaDetails,
} from '../types';
import { AiPromptBar } from './ai-prompt-bar';
import { CatalogSidePanel } from './catalog-views';
import { spin } from './common-styles';
import { FieldChipPopover } from './field-chip-popover';
import { FilterStep } from './filter-step';
import { FormulaCard } from './formula-card';
import { BackIcon, ChevronRightIcon, CloseIcon, CollapseIcon, ExpandIcon, SaveIcon } from './icons';
import { PreviewSplitter } from './preview-splitter';
import { ResultsPreview } from './results-preview';
import { type SharedFormulaAction, SharedFormulaMenu } from './shared-formula-menu';
import { SharedFormulaDeletePopover, SharedFormulaUsagePopover } from './shared-formula-popovers';
import { SharedFormulaStep } from './shared-formula-step';
import { SharedFormulaTooltip } from './shared-formula-tooltip';

type ChipTarget = { name: string; element: HTMLElement; from: number };
type ContextEntry = Attribute | Measure | Filter;

/** What every borderless icon button in the title bar washes to under the pointer. */
const BUTTON_HOVER_TINT = 'rgba(19,29,36,0.04)';

const countToken = (expr: string, name: string): number => expr.split(`[${name}]`).length - 1;

/**
 * Whether two entries are the same shared formula: by server id when both have one, else by name.
 *
 * @param a - One entry.
 * @param b - The other entry.
 * @returns Whether both stand for the same shared formula.
 */
const sameSharedFormula = (a: SharedFormula, b: SharedFormula): boolean =>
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
    out[key.replace(/^\[|\]$/g, '')] = element;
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

const replaceTokenAt = (expr: string, from: number, oldName: string, newName: string): string => {
  const bracketed = `[${oldName}]`;
  if (expr.slice(from, from + bracketed.length) === bracketed) {
    return expr.slice(0, from) + `[${newName}]` + expr.slice(from + bracketed.length);
  }
  const idx = expr.indexOf(bracketed);
  return idx >= 0 ? expr.slice(0, idx) + `[${newName}]` + expr.slice(idx + bracketed.length) : expr;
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

/** Props of {@link TitleButton}. */
interface TitleButtonProps {
  /** Tooltip and accessible name. */
  label: string;
  onClick?: () => void;
  /** For `styled(TitleButton)`. */
  className?: string;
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
  const { label, onClick, className, children } = props;
  return (
    <TitleIconButton
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={className}
    >
      {children}
    </TitleIconButton>
  );
}

/** Props of {@link DialogTitleBar}. */
interface DialogTitleBarProps extends DialogSizing {
  title: string;
  /** The host's back arrow (see `FormulaEditorProps.onBack`); hidden below the editor's own level. */
  onBack?: () => void;
  onClose?: () => void;
  /**
   * A level below the editor — a step, or an edit session: the levels above it, read before the
   * title, and the Back that returns one level up.
   */
  path?: { crumbs: string[]; backLabel: string; onBack: () => void };
}

/**
 * The dialog's title bar: Back when the host set `onBack`, the title, Expand or Collapse when the
 * size can change, and Close. Below the editor's own level it reads as a path, and Back goes one
 * level up: `← Edit Formula › Editing “AOV”`, `← Edit Formula › Save to shared formulas`.
 *
 * @param props - The title, the size, the path below the editor's level and the bar's handlers.
 * @returns The title bar.
 */
function DialogTitleBar(props: DialogTitleBarProps) {
  const { title, size, onToggleSize, onBack, onClose, path } = props;
  const back = path
    ? { label: path.backLabel, onClick: path.onBack }
    : onBack && { label: 'Back', onClick: onBack };
  return (
    <TitleBar>
      {back && (
        <BackButton label={back.label} onClick={back.onClick}>
          <BackIcon color={T.iconPrimary} />
        </BackButton>
      )}
      {path?.crumbs.map((crumb) => (
        <Fragment key={crumb}>
          <Crumb>{crumb}</Crumb>
          <CrumbChevron size={12} color={T.textTertiary} />
        </Fragment>
      ))}
      <TitleText>{title}</TitleText>
      <Spacer />
      {onToggleSize && (
        <>
          <TitleButton label={size === 'small' ? 'Expand' : 'Collapse'} onClick={onToggleSize}>
            {size === 'small' ? (
              <ExpandIcon color={T.iconPrimary} />
            ) : (
              <CollapseIcon color={T.iconPrimary} />
            )}
          </TitleButton>
          <TitleDivider />
        </>
      )}
      <TitleButton label="Close" onClick={onClose}>
        <CloseIcon color={T.iconPrimary} />
      </TitleButton>
    </TitleBar>
  );
}

/**
 * Title-bar text when the host does not name the task (see `FormulaEditorProps.heading`). Matches
 * Fusion's own label for the same action (`UC.DB.EDIT_FORMULA`), so the common case needs no prop.
 */
const DEFAULT_HEADING = 'Edit Formula';

/**
 * Formula editor modal (Sisense DS "Formula Editor States" design): the formula card, its results
 * preview and the AI prompt bar, beside a functions / columns / shared-formulas rail. It opens over
 * a backdrop, at `smallBox` while small and over `inset` while large. The value maps to an sdk-data
 * `CalculatedMeasure`; AI generation streams a suggestion the user accepts or rejects, Explain opens
 * a row above the validation footer, and a chip filter scopes one field.
 *
 * @param props - The editor's props.
 * @returns The dialog and its popovers over a backdrop, or `null` while `open` is false.
 */
function FormulaEditorDialog(props: FormulaEditorProps & DialogSizing) {
  const {
    dataSource,
    columns,
    defaultExpression = '',
    defaultTitle = '',
    defaultColumnFilters = {},
    defaultContext = {},
    size,
    onToggleSize,
    smallBox,
    inset,
    backdropColor = DEFAULT_BACKDROP_COLOR,
    heading = DEFAULT_HEADING,
    onBack,
    open = true,
    catalog = defaultFunctionCatalog,
    outputType = 'measure',
    savedFormulas = [],
    serverValidation = true,
    config,
    enableAi = true,
    onRequestAiFormula,
    onExplainFormula,
    onChange,
    onSubmit,
    onSaveSharedFormula,
    onUpdateSharedFormula,
    onDeleteSharedFormula,
    onCancel,
  } = props;

  const title = defaultTitle;
  const [expression, setExpression] = useState(defaultExpression);
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [columnFilters, setColumnFilters] = useState<Record<string, Filter>>(defaultColumnFilters);
  const [aliasColumns, setAliasColumns] = useState<Record<string, FormulaColumn>>({});
  const [externalContext, setExternalContext] = useState<Record<string, ContextEntry>>(
    () => defaultContext as Record<string, ContextEntry>,
  );
  const [chipTarget, setChipTarget] = useState<ChipTarget | null>(null);
  // A token whose filter is being edited, in a step that replaces the editor's body.
  const [filterStep, setFilterStep] = useState<ChipTarget | null>(null);
  // The results preview's height, once the splitter above it has set one.
  const [previewHeight, setPreviewHeight] = useState<number | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  // The save step. `null` = closed. `{}` = saving the current expression as a NEW shared formula;
  // `{formula}` = updating the one an edit session is open on.
  const [sharedStep, setSharedStep] = useState<{ formula?: SharedFormula } | null>(null);
  const [sharedBusy, setSharedBusy] = useState(false);
  const [sharedError, setSharedError] = useState<string | null>(null);
  // Row ⋯ menu: the formula, its ⋯ button and its row — the menu, and Where used or Delete after it,
  // open right of the button, level with the row, when that fits; otherwise below the button.
  const [rowMenu, setRowMenu] = useState<{
    formula: SharedFormula;
    anchor: DOMRect;
    row: DOMRect;
  } | null>(null);
  // Which management popover is open for `managed`, if any, the row or token it sits beside, and —
  // when it came from the row menu — that menu's button, so it opens where the menu did.
  const [managed, setManaged] = useState<{
    formula: SharedFormula;
    view: 'usage' | 'delete';
    anchor: DOMRect;
    button?: AnchorRect;
  } | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Every hover card in the editor waits for the pointer to rest — see `useHoverIntent`.
  const sharedHover = useHoverIntent<{ formula: SharedFormula; anchor: DOMRect }>();
  const hoveredShared = sharedHover.hovered;
  /**
   * An open edit session: the whole dialog is editing ONE shared formula, with the user's own draft
   * stashed so leaving drops straight back to it.
   */
  const [editSession, setEditSession] = useState<{
    formula: SharedFormula;
    draft: {
      expression: string;
      columnFilters: Record<string, Filter>;
      aliasColumns: Record<string, FormulaColumn>;
      externalContext: Record<string, ContextEntry>;
    };
  } | null>(null);

  // Usage drives Where-used, the delete rule and the update blast radius, so it is loaded for
  // whichever formula is currently under management.
  const usageOid = managed?.formula.oid ?? sharedStep?.formula?.oid ?? editSession?.formula.oid;
  const { usage, isLoading: usageLoading } = useFormulaUsage(usageOid);
  const { app } = useSisenseContext();
  const dashboardHref = useMemo(() => {
    const base = app?.httpClient.url;
    if (!base) return undefined;
    return (oid: string) => `${base}app/main/dashboards/${encodeURIComponent(oid)}`;
  }, [app]);
  const [history, setHistory] = useState({ canUndo: false, canRedo: false });
  const editorRef = useRef<CodeEditorHandle | null>(null);

  // The latest `onChange`, so a host that passes a new callback each render is not called again for
  // an unchanged draft. Written in a layout effect, so it is current before the draft effect runs.
  const onChangeRef = useRef(onChange);
  useLayoutEffect(() => {
    onChangeRef.current = onChange;
  });

  const externalColumns = useMemo<FormulaColumn[]>(
    () =>
      Object.entries(externalContext).map(([name, element]) => {
        // A loaded formula arrives as `[Total Cost]` plus its context entry. Read the source column
        // and the aggregation back off that entry, so the token behaves like one inserted here.
        const source = describeElement(element);
        return {
          name,
          type: columnTypeFromElement((source.sourceElement ?? element) as ContextEntry),
          element: element as FormulaColumn['element'],
          aggregation: optionFromElement(element),
          sharedFormula: isSharedFormulaElement(element),
          ...source,
        };
      }),
    [externalContext],
  );

  /**
   * The host's columns with `merged` filled in from the element. Everything that reads a column
   * goes through this — the browser list AND the card on a token — so the same column cannot offer
   * one menu in the list and another in the formula.
   */
  const hostColumns = useMemo(() => columns.map(withMergedFlag), [columns]);
  const effectiveColumns = useMemo(
    () => [...hostColumns, ...Object.values(aliasColumns), ...externalColumns],
    [hostColumns, aliasColumns, externalColumns],
  );
  const columnByName = useMemo(
    () => new Map(effectiveColumns.map((c) => [c.name, c] as const)),
    [effectiveColumns],
  );
  const effectiveCatalog = useMemo(
    () => filterCatalogForOutputType(catalog, outputType),
    [catalog, outputType],
  );

  const diagnostics = useMemo(
    () => validateFormula(expression, effectiveCatalog, effectiveColumns),
    [expression, effectiveCatalog, effectiveColumns],
  );
  const clientErrorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const isEmpty = expression.trim().length === 0;
  const columnsWithFilters = useMemo(() => Object.keys(columnFilters), [columnFilters]);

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

  const draft: FormulaDraft = useMemo(
    () => ({ title, expression, context: draftContext, columnFilters }),
    [title, expression, draftContext, columnFilters],
  );

  const measure = useMemo(() => {
    if (clientErrorCount > 0 || isEmpty) return null;
    try {
      return draftToMeasure(draft, columns);
    } catch {
      return null;
    }
  }, [clientErrorCount, isEmpty, draft, columns]);

  const { isValidating, serverDiagnostic } = useServerValidation({
    dataSource,
    measure,
    expressionLength: expression.length,
    enabled: serverValidation,
    calculatedDimension: outputType === 'calculatedDimension',
  });

  const firstError = useMemo(() => diagnostics.find((d) => d.severity === 'error'), [diagnostics]);
  const errorMessage = firstError?.message ?? serverDiagnostic?.message ?? null;
  const errorCount = clientErrorCount + (serverDiagnostic ? 1 : 0);
  const canSubmit = !!measure && !serverDiagnostic;

  useEffect(() => {
    onChangeRef.current?.(draft);
  }, [draft]);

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
  const handleInsertFunction = useCallback((name: string) => {
    editorRef.current?.insertText(`${name}()`, 1);
  }, []);

  const handleInsertSharedFormula = useCallback(
    (formula: SharedFormula) => {
      // The same shared formula again reads by the token it already has: one formula, one name.
      // Only a name another column or formula holds still needs a number to stay apart from it.
      const existing = effectiveColumns.find(
        (column) => column.sharedFormula && refersToSharedFormula(column.element, formula),
      );
      const name =
        existing?.name ?? uniqueName(formula.name, new Set(effectiveColumns.map((c) => c.name)));
      const definition =
        formula.measure ??
        measureFactory.customFormula(
          name,
          formula.expression,
          buildContext(formula.expression, effectiveColumns),
        );
      // A saved formula goes in as a reference to it, so the instance knows this formula uses it.
      const element: ContextEntry = formula.oid
        ? referenceSharedFormula(definition, formula.oid)
        : definition;
      // A token the user renamed keeps its own entry; any other reads the formula as it is now.
      if (!existing || !(existing.name in aliasColumns)) {
        setExternalContext((prev) => ({ ...prev, [name]: element }));
      }
      editorRef.current?.insertText(`[${name}]`, 0);
    },
    [effectiveColumns, aliasColumns],
  );

  // Field-card hover intent. The chip, the card, and the aggregation submenu are one "hover group":
  // a shared counter (enter ++ / leave --) closes the card only when the pointer has left ALL of
  // them. A counter (rather than per-element cancel/schedule) avoids the enter-before-leave race
  // when moving between overlapping fixed elements (card → submenu), which otherwise closed the card.
  const chipCloseRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chipHoverN = useRef(0);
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
   * "where used".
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
        setExpression((prev) => replaceTokenAt(prev, target.from, current.name, name));
      }
      // Only this occurrence moves to the new name; the others still answer to the old one, and
      // keep its filter.
      const othersRemain = name !== current.name && countToken(expression, current.name) > 1;
      setColumnFilters((prev) =>
        othersRemain ? clearFilterKeys(prev, name) : clearFilterKeys(prev, current.name, name),
      );
      setChipTarget(null);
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
    const token = target ? columnByName.get(target.name) : undefined;
    const definition = definitionOf(token);
    if (!target || !definition) return;
    const inner = unbracketContext(
      (token?.element as { context?: Record<string, ContextEntry> }).context,
    );
    setExternalContext((prev) => {
      // An entry the outer formula already holds wins — it is the same column, bound the way this
      // formula binds it.
      const next = { ...prev };
      for (const [name, element] of Object.entries(inner)) {
        if (!(name in next)) next[name] = element;
      }
      return next;
    });
    setExpression((prev) => flattenToken(prev, target.from, target.name, definition));
    setChipTarget(null);
  }, [chipTarget, columnByName]);

  /** Renames just this token. The column it reads, and the rest of the formula, are untouched. */
  const handleRename = useCallback(
    (oldName: string, newName: string) => {
      const target = chipTarget;
      const trimmed = newName.trim();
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

  const applyOccurrenceFilter = useCallback(
    (target: ChipTarget, filter: Filter) => {
      if (countToken(expression, target.name) > 1) {
        const unique = uniqueName(target.name, new Set(effectiveColumns.map((c) => c.name)));
        const source = columnByName.get(target.name);
        if (source)
          setAliasColumns((prev) => ({
            ...prev,
            [unique]: { ...source, name: unique, originalName: source.originalName ?? source.name },
          }));
        setExpression((prev) => replaceTokenAt(prev, target.from, target.name, unique));
        setColumnFilters((prev) => ({ ...prev, [unique]: filter }));
      } else {
        setColumnFilters((prev) => ({ ...prev, [target.name]: filter }));
      }
    },
    [expression, effectiveColumns, columnByName],
  );

  const handleFilterChange = useCallback((name: string, filter: Filter | null) => {
    setColumnFilters((prev) => {
      const next = { ...prev };
      if (filter) next[name] = filter;
      else delete next[name];
      return next;
    });
  }, []);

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
      ),
    [measure, draft, savedFormulas, columns],
  );

  const handleSubmit = useCallback(() => {
    const submitted = outgoingMeasure();
    if (submitted) onSubmit?.(submitted, draft);
  }, [outgoingMeasure, onSubmit, draft]);

  const openSaveShared = useCallback(() => {
    setSharedError(null);
    setSharedStep({});
  }, []);

  // Where used needs a server id; edit and delete also need a host that can persist.
  const sharedMenuActions = useCallback(
    (formula: SharedFormula): SharedFormulaAction[] => {
      // No insert: a click on the row inserts the formula.
      const actions: SharedFormulaAction[] = [];
      if (formula.oid) actions.push('usage');
      // An edit session owns the dialog — no second edit, and no deleting from under it.
      if (editSession) return actions;
      if (formula.oid && onUpdateSharedFormula) actions.push('edit');
      if (formula.oid && onDeleteSharedFormula) actions.push('delete');
      return actions;
    },
    [editSession, onUpdateSharedFormula, onDeleteSharedFormula],
  );

  const startEditSession = useCallback(
    (formula: SharedFormula) => {
      // The shared formula's own context resolves its tokens; the user's aliases/filters belong to
      // the stashed draft, not to it. Its token filters come back as filters on its tokens.
      const own = liftFieldScopedFilters(
        formula.expression,
        unbracketContext(formula.measure?.context),
      );
      // One render, as on the way out (see `leaveEditSession`).
      unstable_batchedUpdates(() => {
        setSharedError(null);
        setEditSession({
          formula,
          draft: { expression, columnFilters, aliasColumns, externalContext },
        });
        setExternalContext(own.context);
        setAliasColumns({});
        setColumnFilters(own.columnFilters);
        setExpression(own.expression);
      });
      editorRef.current?.focus();
    },
    [expression, columnFilters, aliasColumns, externalContext],
  );

  const leaveEditSession = useCallback(() => {
    if (!editSession) return;
    const { draft } = editSession;
    // One render, wherever it is called from: a legacy root renders each update made outside
    // React's own events at once, and the user's formula would meet the session's context and
    // filters on the way — and preview that mix.
    unstable_batchedUpdates(() => {
      setExpression(draft.expression);
      setColumnFilters(draft.columnFilters);
      setAliasColumns(draft.aliasColumns);
      setExternalContext(draft.externalContext);
      setEditSession(null);
      setSharedStep(null);
    });
  }, [editSession]);

  const handleHoverSharedRow = useCallback(
    (formula: SharedFormula | null, rect?: DOMRect) => {
      if (formula && rect) sharedHover.open({ formula, anchor: rect });
      else sharedHover.close();
    },
    [sharedHover],
  );

  const handleOpenSharedMenu = useCallback(
    (formula: SharedFormula, rect: DOMRect, row?: DOMRect) => {
      setRowMenu({ formula, anchor: rect, row: row ?? rect });
    },
    [],
  );

  const handleSharedMenuSelect = useCallback(
    (action: SharedFormulaAction) => {
      if (!rowMenu) return;
      const { formula, row, anchor } = rowMenu;
      setRowMenu(null);
      if (action === 'edit') startEditSession(formula);
      else setManaged({ formula, view: action, anchor: row, button: anchor });
    },
    [rowMenu, startEditSession],
  );

  const handleConfirmDelete = useCallback(() => {
    const formula = managed?.formula;
    if (!formula?.oid || !onDeleteSharedFormula) return;
    setDeleteBusy(true);
    setDeleteError(null);
    Promise.resolve(onDeleteSharedFormula(formula))
      .then(() => {
        setDeleteBusy(false);
        setManaged(null);
      })
      .catch((reason: unknown) => {
        setDeleteBusy(false);
        setDeleteError(reason instanceof Error ? reason.message : 'Could not delete the formula.');
      });
  }, [managed, onDeleteSharedFormula]);

  const handleSubmitShared = useCallback(
    (details: SharedFormulaDetails) => {
      const existing = sharedStep?.formula;
      // In an edit session the expression IS the live one, so its freshly-built measure carries the
      // right context; otherwise an existing entry keeps its own.
      const withMeasure: SharedFormulaDetails = {
        ...details,
        measure:
          (editSession ? outgoingMeasure() : existing?.measure ?? outgoingMeasure()) ?? undefined,
      };
      setSharedBusy(true);
      setSharedError(null);
      Promise.resolve(
        existing?.oid
          ? onUpdateSharedFormula?.(existing.oid, withMeasure)
          : onSaveSharedFormula?.(withMeasure),
      )
        .then(() => {
          // One render, also on a host that mounts the editor on a legacy root, which batches only
          // inside React's own events (see `leaveEditSession`).
          unstable_batchedUpdates(() => {
            setSharedBusy(false);
            setSharedStep(null);
            // The session's whole purpose was this update — finish it and restore the user's draft.
            if (editSession) leaveEditSession();
          });
        })
        .catch((reason: unknown) => {
          setSharedBusy(false);
          setSharedError(reason instanceof Error ? reason.message : 'Could not save the formula.');
        });
    },
    [
      sharedStep,
      outgoingMeasure,
      editSession,
      leaveEditSession,
      onSaveSharedFormula,
      onUpdateSharedFormula,
    ],
  );

  const handleFormat = useCallback(() => {
    if (!decide) setExpression((prev) => formatFormula(prev));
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
  // A calculated dimension has no single value to show.
  const showResults = outputType !== 'calculatedDimension';
  const filterStepAttribute = filterStep
    ? (columnByName.get(filterStep.name)?.element as Attribute | undefined)
    : undefined;
  // The row keeps its ⋯ while its menu, or the Where used or Delete that replaced it, is open.
  const menuFormula = rowMenu?.formula ?? (managed?.button ? managed.formula : undefined);

  const catalogData = {
    catalog: effectiveCatalog,
    columns: hostColumns,
    savedFormulas,
    onInsertFunction: handleInsertFunction,
    onInsertColumn: handleInsertColumn,
    onInsertAggregated: handleInsertAggregated,
    onInsertShared: handleInsertSharedFormula,
    onOpenSharedMenu: handleOpenSharedMenu,
    onHoverSharedRow: handleHoverSharedRow,
    activeSharedName: editSession?.formula.name,
    sharedMenuOpenFor: menuFormula ? menuFormula.oid ?? menuFormula.name : undefined,
  };

  const formulaCard = (
    <FormulaCard
      editorRef={editorRef}
      value={displayExpression}
      onChange={(v) => {
        if (!decide) setExpression(v);
      }}
      onCursorChange={setCursor}
      onHistoryChange={setHistory}
      catalog={effectiveCatalog}
      columns={effectiveColumns}
      columnsWithFilters={columnsWithFilters}
      onChipClick={handleChipClick}
      onChipHover={hoverChipCard}
      onChipHoverEnd={chipGroupLeave}
      placeholder={
        outputType === 'calculatedDimension'
          ? "e.g. CASE WHEN [Age] < 18 THEN 'Minor' ELSE 'Adult' END"
          : 'Start typing, pick a function, or describe the calculation below'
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
      cursorText={`Ln ${cursor.line}, Col ${cursor.column}`}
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
      {/* Inside the column, so entering a session moves the formula down and leaves the catalogue
          beside it where it was. */}
      {editSession && (
        <SessionBanner>
          {/* The stable half renders immediately and never changes; the reach is appended only once
              the usage request has settled, so the banner never rewrites a sentence mid-flight. */}
          <div>The formula you were writing is kept; leaving editing returns to it.</div>
          <SessionReach>{usageLoading ? '\u00a0' : describeBlastRadius(usage)}</SessionReach>
        </SessionBanner>
      )}
      {formulaCard}

      {showResults && (
        <>
          <PreviewSplitter onResize={setPreviewHeight} />
          <ResultsPreview
            dataSource={dataSource}
            measure={measure}
            hasErrors={errorCount > 0}
            isEmpty={isEmpty}
            dimmed={decide}
            height={previewHeight ?? undefined}
          />
        </>
      )}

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
          key={chipTarget.name}
          name={chipTarget.name}
          column={columnByName.get(chipTarget.name)}
          anchorEl={chipTarget.element}
          hasFilter={Boolean(columnFilters[chipTarget.name])}
          allowFilter={outputType !== 'calculatedDimension'}
          description={chipSharedFormula?.description}
          onChangeAggregation={handleChangeAggregation}
          onFlatten={handleFlatten}
          onShowUsage={
            chipSharedFormula?.oid
              ? () => {
                  setManaged({
                    formula: chipSharedFormula,
                    view: 'usage',
                    anchor: chipTarget.element.getBoundingClientRect(),
                  });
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
        />
      )}
    </>
  );

  // The hovered row's formula as the list has it now: after an update, the copy the row handed over
  // on hover is out of date. Not over a menu, a popover or a step, which cover the rows.
  const tooltipFormula =
    hoveredShared && !rowMenu && !managed && !sharedStep && !filterStep
      ? savedFormulas.find((formula) => sameSharedFormula(formula, hoveredShared.formula))
      : undefined;

  // Escape goes one level up: what shows over the formula first, then a step, then an edit session,
  // then the dialog itself. Menus and popovers close on it themselves, before it gets here.
  const overlayRef = useRef<HTMLDivElement | null>(null);
  useDialogKeys(overlayRef, () => {
    if (chipTarget) setChipTarget(null);
    else if (tooltipFormula) sharedHover.close();
    else if (decide || ai.generate.busy) ai.generate.dismiss();
    else if (sharedStep) setSharedStep(null);
    else if (filterStep) setFilterStep(null);
    else if (editSession) leaveEditSession();
    else onCancel?.();
  });

  if (!open) return null;

  const sessionTitle = editSession ? `Editing “${editSession.formula.name}”` : undefined;
  const titleText = sessionTitle ?? heading;
  const closeSharedStep = () => setSharedStep(null);
  const closeFilterStep = () => setFilterStep(null);
  // Save, Update and a token's filter open as a step in this frame, never as a dialog over it.
  let stepTitle: string | undefined;
  if (sharedStep)
    stepTitle = sharedStep.formula?.oid ? 'Update shared formula' : 'Save to shared formulas';
  else if (filterStep && filterStepAttribute) stepTitle = `Filter · ${filterStep.name}`;
  // Every level below the editor's own reads as a path with a Back: a step returns to the formula
  // (or the edit session it opened from), an edit session returns to the user's own formula.
  let path: DialogTitleBarProps['path'];
  if (stepTitle) {
    path = {
      crumbs: sessionTitle ? [heading, sessionTitle] : [heading],
      backLabel: 'Back to the formula',
      onBack: sharedStep ? closeSharedStep : closeFilterStep,
    };
  } else if (sessionTitle) {
    path = { crumbs: [heading], backLabel: 'Back to your formula', onBack: leaveEditSession };
  }
  const dialog = (
    <DialogPanel
      style={panelPlacement(size, inset, smallBox)}
      role="dialog"
      aria-modal="true"
      aria-label={titleText}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <DialogTitleBar
        title={stepTitle ?? titleText}
        size={size}
        onToggleSize={onToggleSize}
        onBack={onBack}
        onClose={onCancel}
        path={path}
      />

      {/* Hidden rather than unmounted while a step is open, so Back finds the formula, its undo
          history and the rail exactly as they were. */}
      <Body $hidden={Boolean(stepTitle)}>
        {leftColumn}
        <CatalogSidePanel data={catalogData} dimmed={decide} compact={size === 'small'} />
      </Body>

      {sharedStep && (
        <SharedFormulaStep
          expression={editSession ? expression : sharedStep.formula?.expression ?? expression}
          formula={sharedStep.formula}
          defaultName={title.trim() || aiPrompt.trim()}
          busy={sharedBusy}
          error={sharedError}
          // Updating a formula others depend on states the blast radius before it is applied.
          notice={sharedStep.formula?.oid ? describeBlastRadius(usage) : undefined}
          onSubmit={handleSubmitShared}
          onBack={closeSharedStep}
        />
      )}
      {!sharedStep && filterStep && filterStepAttribute && (
        <FilterStep
          name={filterStep.name}
          filter={columnFilters[filterStep.name] ?? filterFactory.members(filterStepAttribute, [])}
          dataSource={dataSource}
          onApply={(filter) => {
            applyOccurrenceFilter(filterStep, filter);
            setFilterStep(null);
          }}
          onBack={closeFilterStep}
        />
      )}

      <Footer $hidden={Boolean(stepTitle)}>
        {editSession ? (
          <>
            <Spacer />
            <SecondaryButton type="button" onClick={leaveEditSession}>
              Leave editing
            </SecondaryButton>
            <PrimaryButton
              type="button"
              disabled={!canSubmit || decide}
              onClick={() => {
                setSharedError(null);
                setSharedStep({ formula: editSession.formula });
              }}
            >
              Update shared formula
            </PrimaryButton>
          </>
        ) : (
          <>
            {onSaveSharedFormula && (
              <LinkButton
                type="button"
                $enabled={canSubmit}
                disabled={!canSubmit || decide}
                onClick={openSaveShared}
              >
                <SaveIcon color={T.textLink} />
                Save to Shared Formula
              </LinkButton>
            )}
            <Spacer />
            {onCancel && (
              <SecondaryButton type="button" onClick={onCancel}>
                Cancel
              </SecondaryButton>
            )}
            <PrimaryButton type="button" disabled={!canSubmit || decide} onClick={handleSubmit}>
              OK
            </PrimaryButton>
          </>
        )}
      </Footer>
    </DialogPanel>
  );

  // The dialog closes on a direct backdrop press only: a press bubbling up from a nested popover —
  // chip card, filter editor — must not tear the modal down.
  const popoverLayer = (
    <>
      {popovers}
      {tooltipFormula && hoveredShared && (
        <SharedFormulaTooltip formula={tooltipFormula} anchor={hoveredShared.anchor} />
      )}
      {rowMenu && (
        <SharedFormulaMenu
          anchor={rowMenu.anchor}
          row={rowMenu.row}
          actions={sharedMenuActions(rowMenu.formula)}
          onSelect={handleSharedMenuSelect}
          onClose={() => setRowMenu(null)}
        />
      )}
      {managed?.view === 'usage' && (
        <SharedFormulaUsagePopover
          anchor={managed.anchor}
          button={managed.button}
          name={managed.formula.name}
          usage={usage}
          isLoading={usageLoading}
          dashboardHref={dashboardHref}
          onClose={() => setManaged(null)}
        />
      )}
      {managed?.view === 'delete' && (
        <SharedFormulaDeletePopover
          anchor={managed.anchor}
          button={managed.button}
          name={managed.formula.name}
          usage={usage}
          isLoading={usageLoading}
          busy={deleteBusy}
          error={deleteError}
          onSeeUsage={() => setManaged({ ...managed, view: 'usage' })}
          onConfirm={handleConfirmDelete}
          onClose={() => {
            setManaged(null);
            setDeleteError(null);
          }}
        />
      )}
    </>
  );

  return (
    <Overlay
      ref={overlayRef}
      style={{ background: backdropColor }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel?.();
      }}
    >
      {dialog}
      {popoverLayer}
    </Overlay>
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
 *   placed (`smallBox`, `inset`, `backdropColor`), its `heading`, and the `onBack` / `onCancel`
 *   controls of its title bar and footer.
 * @returns The placeholder dialog over its backdrop.
 */
function FormulaEditorLoadingDialog(
  props: Pick<
    FormulaEditorProps,
    'smallBox' | 'inset' | 'backdropColor' | 'heading' | 'onBack' | 'onCancel'
  > &
    DialogSizing,
) {
  const {
    size,
    onToggleSize,
    smallBox,
    inset,
    backdropColor = DEFAULT_BACKDROP_COLOR,
    heading = DEFAULT_HEADING,
    onBack,
    onCancel,
  } = props;

  const overlayRef = useRef<HTMLDivElement | null>(null);
  useDialogKeys(overlayRef, () => onCancel?.());

  const dialog = (
    <DialogPanel
      style={panelPlacement(size, inset, smallBox)}
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <DialogTitleBar
        title={heading}
        size={size}
        onToggleSize={onToggleSize}
        onBack={onBack}
        onClose={onCancel}
      />

      <LoadingBody>
        <Spinner role="status" aria-label="Loading the formula editor" />
      </LoadingBody>

      <Footer>
        <Spacer />
        {onCancel && (
          <SecondaryButton type="button" onClick={onCancel}>
            Cancel
          </SecondaryButton>
        )}
        <PrimaryButton type="button" disabled>
          OK
        </PrimaryButton>
      </Footer>
    </DialogPanel>
  );

  return (
    <Overlay ref={overlayRef} style={{ background: backdropColor }}>
      {dialog}
    </Overlay>
  );
}

/**
 * The open editor. Owns the size while the host leaves it uncontrolled, so the switch from the
 * loading placeholder to the editor keeps it, and every opening starts at `defaultSize` again.
 *
 * @param props - The editor's props.
 * @returns The placeholder while `loading`, then the editor.
 */
function OpenFormulaEditor(props: FormulaEditorProps) {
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

  if (props.loading) {
    return (
      <FormulaEditorLoadingDialog
        size={size}
        onToggleSize={onToggleSize}
        smallBox={props.smallBox}
        inset={props.inset}
        backdropColor={props.backdropColor}
        heading={props.heading}
        onBack={props.onBack}
        onCancel={props.onCancel}
      />
    );
  }
  return <FormulaEditorDialog {...props} size={size} onToggleSize={onToggleSize} />;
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
const DEFAULT_BACKDROP_COLOR = 'rgba(19,29,36,0.4)';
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
const SessionReach = styled.div`
  color: ${T.textSecondary};
`;
const SessionBanner = styled.div`
  flex: none;
  /* Two lines are reserved from the start, so filling the second one shifts nothing. */
  min-height: 34px;
  padding: 8px 12px;
  background: ${T.brand25};
  border: 1px solid ${T.brand};
  border-radius: ${T.radiusM};
  font-family: ${T.fontUi};
  font-size: 12px;
  line-height: 17px;
  color: ${T.textPrimary};
`;

/** The dialog's look; where it sits is `panelPlacement`. */
const DialogPanel = styled.div`
  display: flex;
  flex-direction: column;
  background: ${T.bgPrimary};
  border-radius: ${T.radiusModal};
  overflow: hidden;
  /* The floating elevation sets the dialog apart even over a transparent backdrop. */
  box-shadow: ${T.shadowFloating};
`;
const TitleBar = styled.div`
  flex: none;
  height: 48px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 12px 0 16px;
  background: ${T.bgPrimary};
  border-bottom: 1px solid ${T.borderDefault};
`;
/** A level above the current one, read before its title. */
const Crumb = styled.div`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: ${T.fontDisplay};
  font-size: 14px;
  line-height: 20px;
  color: ${T.textSecondary};
  white-space: nowrap;
`;
const CrumbChevron = styled(ChevronRightIcon)`
  flex: none;
`;
const TitleText = styled.div`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-weight: 600;
  font-size: 15px;
  line-height: 20px;
  color: ${T.textStrong};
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
  gap: 10px;
  padding: 10px;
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
  /* The regular footer's tallest child is the 32px "Save to Shared Formula" link, an edit
     session's is a 28px button. Pinning the height keeps the dialog from shrinking on the way in. */
  min-height: 52px;
  box-sizing: border-box;
  /* The title bar's inset, so the footer's first item starts where the title does. */
  padding: 10px 16px;
  background: ${T.bgPrimary};
  border-top: 1px solid ${T.borderDefault};
  ${({ $hidden }) => $hidden && 'display: none;'}
`;
// Looks enabled whenever the formula can be saved, even while an AI suggestion holds the button.
const LinkButton = styled.button<{ $enabled: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  /* Pulled left by its own padding, so the icon — not the hover area — lines up with the title. */
  margin-left: -10px;
  border: none;
  background: transparent;
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.textLink};
  opacity: ${({ $enabled }) => ($enabled ? 1 : 0.5)};
  cursor: ${({ $enabled }) => ($enabled ? 'pointer' : 'not-allowed')};
`;
const SecondaryButton = styled.button`
  height: 28px;
  padding: 0 18px;
  border: none;
  background: ${T.borderSubtle};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.textPrimary};
  cursor: pointer;
`;
const PrimaryButton = styled.button`
  height: 28px;
  padding: 0 26px;
  border: none;
  background: ${T.brand};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.textPrimary};
  opacity: 1;
  cursor: pointer;
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;
