import { useEffect, useRef, useState } from 'react';

import styled from '@emotion/styled';

import type { AggregationOption } from '../core/column-aggregations';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { tokens as T } from '../tokens';
import type { FormulaColumn, FunctionEntry, SharedFormula } from '../types';
import { ColumnsList, FunctionsList, SearchBox, SharedList } from './catalog-content';
import { COMPACT_SIDE_PANEL_WIDTH, SIDE_PANEL_WIDTH } from './step-styles';

interface CatalogData {
  catalog: FunctionEntry[];
  columns: FormulaColumn[];
  savedFormulas: SharedFormula[];
  onInsertFunction: (entry: FunctionEntry) => void;
  onInsertColumn: (name: string) => void;
  onInsertAggregated: (column: FormulaColumn, option: AggregationOption) => void;
  /** Whether columns go in as they are, with no aggregation menu: a calculated dimension's. */
  rawColumns?: boolean;
  onInsertShared: (f: SharedFormula) => void;
  /** Opens Manage for a shared formula; without it the rows have no Manage button. */
  onManageShared?: (f: SharedFormula) => void;
  onHoverSharedRow?: (f: SharedFormula | null, rect?: DOMRect) => void;
  /** Name of the shared formula being edited (Edit formula), if any. */
  activeSharedName?: string;
}

const DimVeil = styled.div`
  position: absolute;
  inset: 0;
  background: ${T.veil};
  cursor: not-allowed;
  z-index: 5;
`;

/** A tab of the rail. */
export type PanelTab = 'functions' | 'columns' | 'shared';

/** The tab the rail opens on: the data model's columns, which most formulas start from. */
export const DEFAULT_PANEL_TAB: PanelTab = 'columns';

/** Props of `CatalogSidePanel`. */
interface CatalogSidePanelProps {
  /** Catalog contents plus the insert, manage and hover callbacks of its lists. */
  data: CatalogData;
  /** Whether to veil the panel and block interaction, as while an AI suggestion awaits a decision. */
  dimmed?: boolean;
  /**
   * Whether the rail sits in the small dialog: it takes a share of the width there, and the shared
   * formulas tab is labelled just "Formulas".
   */
  compact?: boolean;
  /** Whether the shared formulas tab shows; off where shared formulas are. Defaults to `true`. */
  shared?: boolean;
  /** The open tab, when the dialog decides it — Edit formula opens on Columns again. */
  tab?: PanelTab;
  /** Called with the tab the user opens. */
  onTabChange?: (tab: PanelTab) => void;
  /** Called with the rail's width whenever it changes, so Manage's panel can be as wide. */
  onWidth?: (width: number) => void;
}

/**
 * Right-hand rail of the modal: Functions, Columns and Shared formulas tabs, each a searchable list
 * whose rows insert on click. The tab and the searches survive a change of the dialog's size.
 *
 * @param props - The catalog data, whether the panel is dimmed, whether it is compact, and the open
 *   tab when the dialog holds it.
 * @returns The side panel.
 */
export function CatalogSidePanel(props: CatalogSidePanelProps) {
  const { data, dimmed, compact, shared = true, onTabChange, onWidth } = props;
  const { t } = useEditorTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const [ownTab, setOwnTab] = useState<PanelTab>(DEFAULT_PANEL_TAB);
  const asked = props.tab ?? ownTab;
  // A tab that is not offered, as a kept draft's shared formulas tab, opens on the default one.
  const tab = asked === 'shared' && !shared ? DEFAULT_PANEL_TAB : asked;
  const setTab = (next: PanelTab) => {
    setOwnTab(next);
    onTabChange?.(next);
  };
  const [fnQuery, setFnQuery] = useState('');
  const [colQuery, setColQuery] = useState('');
  const [sharedQuery, setSharedQuery] = useState('');
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || !onWidth || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => onWidth(panel.getBoundingClientRect().width));
    observer.observe(panel);
    return () => observer.disconnect();
  }, [onWidth, compact]);

  const tabs: { key: PanelTab; label: string }[] = [
    { key: 'functions', label: t('formulaEditor.catalog.tabs.functions') },
    { key: 'columns', label: t('formulaEditor.catalog.tabs.columns') },
    ...(shared
      ? [
          {
            key: 'shared' as const,
            label: compact
              ? t('formulaEditor.catalog.tabs.sharedFormulasCompact')
              : t('formulaEditor.catalog.tabs.sharedFormulas'),
          },
        ]
      : []),
  ];

  return (
    <SidePanel ref={panelRef} $compact={compact} $shared={shared}>
      <TabList role="tablist">
        {tabs.map(({ key, label }) => (
          <Tab
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            data-label={label}
            data-testid={`csdk-formula-editor-tab-${key}`}
            $active={tab === key}
            onClick={() => setTab(key)}
          >
            {label}
          </Tab>
        ))}
      </TabList>
      <TabPanel role="tabpanel">
        {tab === 'functions' && (
          <>
            <SearchWrap>
              <SearchBox
                placeholder={t('formulaEditor.catalog.functions.search')}
                value={fnQuery}
                onChange={setFnQuery}
              />
            </SearchWrap>
            <FunctionsList
              catalog={data.catalog}
              query={fnQuery}
              onInsert={data.onInsertFunction}
            />
          </>
        )}
        {tab === 'columns' && (
          <>
            <SearchWrap>
              <SearchBox
                placeholder={t('formulaEditor.catalog.columns.search')}
                value={colQuery}
                onChange={setColQuery}
              />
            </SearchWrap>
            <ColumnsList
              columns={data.columns}
              query={colQuery}
              onInsertAggregated={data.onInsertAggregated}
              rawOnly={data.rawColumns}
            />
          </>
        )}
        {tab === 'shared' && (
          <>
            <SearchWrap>
              <SearchBox
                placeholder={t('formulaEditor.catalog.shared.search')}
                value={sharedQuery}
                onChange={setSharedQuery}
              />
            </SearchWrap>
            <SharedList
              savedFormulas={data.savedFormulas}
              query={sharedQuery}
              onInsert={data.onInsertShared}
              onManage={data.onManageShared}
              onHoverRow={data.onHoverSharedRow}
              activeName={data.activeSharedName}
            />
          </>
        )}
      </TabPanel>
      {dimmed && <DimVeil />}
    </SidePanel>
  );
}

const SearchWrap = styled.div`
  flex: none;
  /* 8px in, like the rows' hover fills, so the box lines up with them. */
  padding: 10px 8px;
`;
// Compact, the rail is as wide as its tabs and no wider — its lists take the width the tabs give —
// but never narrower than Manage's own width: short labels, as in Japanese, would cut the lists'
// names. With shared formulas off its two tabs would make it narrower, so it keeps the share of the
// dialog it had before. Otherwise a fixed width. Manage takes the width the rail had (`onWidth`).
const SidePanel = styled.div<{ $compact?: boolean; $shared: boolean }>`
  flex: none;
  display: flex;
  flex-direction: column;
  background: ${T.bgRaised};
  border-left: 1px solid ${T.borderDefault};
  min-height: 0;
  overflow: hidden;
  position: relative;
  width: ${({ $compact, $shared }) =>
    !$compact ? SIDE_PANEL_WIDTH : $shared ? 'max-content' : 'calc(37% - 20px)'};
  min-width: ${({ $compact, $shared }) =>
    $compact && $shared ? COMPACT_SIDE_PANEL_WIDTH : 'auto'};
`;
/**
 * The tabs span the rail edge to edge (inside its 8px padding), side by side with no gaps: three,
 * or two with shared formulas off, in equal shares.
 */
const TabList = styled.div`
  flex: none;
  position: relative;
  display: flex;
  /* The tabs sit on the divider and are 36px tall, whatever the row's height — so their hover fill
     is never taller than that. */
  align-items: flex-end;
  /* As tall as the work area's top padding plus the formula card's header, so the row's divider
     and the card's meet; the 36px tabs sit on it. */
  height: 44px;
  padding: 0 8px;
  /* The divider stops where the first and last tab do, not at the panel's edges. */
  &::after {
    content: '';
    position: absolute;
    left: 8px;
    right: 8px;
    bottom: 0;
    height: 1px;
    background: ${T.borderDefault};
  }
`;
// The design system's tab states: default (regular label), hover (a soft fill, top corners rounded),
// active (semibold label over a 2px brand underline that sits on the divider) and active + hover
// (both). The label's bold width is reserved by a hidden copy of it (`::after`), so switching tabs
// never moves its neighbours.
const Tab = styled.button<{ $active: boolean }>`
  position: relative;
  /* Equal shares of the row, so the tabs span the rail; never narrower than their label. */
  flex: 1 1 0;
  /* Above the row's divider, so the underline is solid where they cross. */
  z-index: 1;
  display: inline-grid;
  justify-items: center;
  align-content: center;
  height: 36px;
  padding: 0 8px;
  border: none;
  background: transparent;
  border-radius: 4px 4px 0 0;
  transition: background-color 0.12s ease;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  font-weight: ${({ $active }) => ($active ? 600 : 400)};
  color: ${T.textPrimary};
  white-space: nowrap;
  cursor: pointer;
  &::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2px;
    background: ${T.brand};
    opacity: ${({ $active }) => ($active ? 1 : 0)};
  }
  &::after {
    content: attr(data-label);
    font-weight: 600;
    height: 0;
    overflow: hidden;
    /* \`overflow: hidden\` alone would let a squeezed tab drop this reserve to 0, so pin it. */
    min-width: max-content;
    visibility: hidden;
    pointer-events: none;
    user-select: none;
  }
  &:hover {
    background: ${T.hover};
  }
  &:focus-visible {
    outline: none;
    background: ${T.hover};
  }
`;
const TabPanel = styled.div`
  flex: 1;
  min-height: 0;
  /* However long a row's name, the panel's width is the tabs', not the list's. */
  contain: inline-size;
  display: flex;
  flex-direction: column;
`;
