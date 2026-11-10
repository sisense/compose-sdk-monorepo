import { useState } from 'react';

import styled from '@emotion/styled';

import type { AggregationOption } from '../core/column-aggregations';
import { tokens as T } from '../tokens';
import type { FormulaColumn, FunctionEntry, SharedFormula } from '../types';
import { ColumnsList, FunctionsList, SearchBox, SharedList } from './catalog-content';
import { CollapseAllIcon } from './icons';

/** Props of `CollapseAllButton`. */
interface CollapseAllButtonProps {
  /** Called when the button is clicked; the owner bumps the Columns list's collapse-all signal. */
  onClick: () => void;
}

/**
 * Turns a wide model's rail into a table index, and back.
 *
 * @param props - The click handler.
 * @returns The collapse/expand-all button.
 */
function CollapseAllButton(props: CollapseAllButtonProps) {
  const { onClick } = props;
  return (
    <CollapseButton
      type="button"
      title="Collapse or expand all tables"
      aria-label="Collapse or expand all tables"
      onClick={onClick}
    >
      <CollapseAllIcon size={15} color={T.textSecondary} />
    </CollapseButton>
  );
}

const SearchRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;
const CollapseButton = styled.button`
  flex: none;
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  &:hover {
    background: rgba(19, 29, 36, 0.06);
  }
`;

interface CatalogData {
  catalog: FunctionEntry[];
  columns: FormulaColumn[];
  savedFormulas: SharedFormula[];
  onInsertFunction: (name: string) => void;
  onInsertColumn: (name: string) => void;
  onInsertAggregated: (column: FormulaColumn, option: AggregationOption) => void;
  onInsertShared: (f: SharedFormula) => void;
  onOpenSharedMenu?: (f: SharedFormula, rect: DOMRect, row: DOMRect) => void;
  onHoverSharedRow?: (f: SharedFormula | null, rect?: DOMRect) => void;
  /** Name of the shared formula under edit, if an edit session is open. */
  activeSharedName?: string;
  /** Row whose ⋯ menu is open, so the button stays visible while it is. */
  sharedMenuOpenFor?: string;
}

const DimVeil = styled.div`
  position: absolute;
  inset: 0;
  background: rgba(249, 249, 251, 0.68);
  cursor: not-allowed;
  z-index: 5;
`;

type PanelTab = 'functions' | 'columns' | 'shared';

/** Props of `CatalogSidePanel`. */
interface CatalogSidePanelProps {
  /** Catalog contents plus the insert, menu and hover callbacks of its lists. */
  data: CatalogData;
  /** Whether to veil the panel and block interaction, as while an AI suggestion awaits a decision. */
  dimmed?: boolean;
  /**
   * Whether the rail sits in the small dialog: it takes a share of the width there, and the shared
   * formulas tab is labelled just "Formulas".
   */
  compact?: boolean;
}

/**
 * Right-hand rail of the modal: Functions, Columns and Shared formulas tabs, each a searchable list
 * whose rows insert on click. The tab and the searches survive a change of the dialog's size.
 *
 * @param props - The catalog data, whether the panel is dimmed, and whether it is compact.
 * @returns The side panel.
 */
export function CatalogSidePanel(props: CatalogSidePanelProps) {
  const { data, dimmed, compact } = props;
  const [tab, setTab] = useState<PanelTab>('functions');
  const [fnQuery, setFnQuery] = useState('');
  const [colQuery, setColQuery] = useState('');
  const [collapseAll, setCollapseAll] = useState(0);
  const [sharedQuery, setSharedQuery] = useState('');
  const tabs: { key: PanelTab; label: string }[] = [
    { key: 'functions', label: 'Functions' },
    { key: 'columns', label: 'Columns' },
    { key: 'shared', label: compact ? 'Formulas' : 'Shared formulas' },
  ];

  return (
    <SidePanel $compact={compact}>
      <TabList role="tablist">
        {tabs.map(({ key, label }) => (
          <Tab
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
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
              <SearchBox placeholder="Search functions…" value={fnQuery} onChange={setFnQuery} />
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
              <SearchRow>
                <SearchBox placeholder="Search columns…" value={colQuery} onChange={setColQuery} />
                <CollapseAllButton onClick={() => setCollapseAll((n) => n + 1)} />
              </SearchRow>
            </SearchWrap>
            <ColumnsList
              columns={data.columns}
              query={colQuery}
              onInsertAggregated={data.onInsertAggregated}
              collapseAllSignal={collapseAll}
            />
          </>
        )}
        {tab === 'shared' && (
          <>
            <SearchWrap>
              <SearchBox
                placeholder="Search shared formulas…"
                value={sharedQuery}
                onChange={setSharedQuery}
              />
            </SearchWrap>
            <SharedList
              savedFormulas={data.savedFormulas}
              query={sharedQuery}
              onInsert={data.onInsertShared}
              onOpenMenu={data.onOpenSharedMenu}
              onHoverRow={data.onHoverSharedRow}
              activeName={data.activeSharedName}
              menuOpenFor={data.sharedMenuOpenFor}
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
  padding: 10px 14px;
`;
// Compact, the rail takes a share of the small dialog; otherwise a fixed width.
const SidePanel = styled.div<{ $compact?: boolean }>`
  flex: none;
  display: flex;
  flex-direction: column;
  background: ${T.bgPrimary};
  border-left: 1px solid ${T.borderDefault};
  min-height: 0;
  overflow: hidden;
  position: relative;
  width: ${({ $compact }) => ($compact ? 'calc(37% - 20px)' : '300px')};
`;
/** The tabs span the rail: any width beyond their labels goes between them. */
const TabList = styled.div`
  flex: none;
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 2px;
  height: 40px;
  padding: 0 8px;
  border-bottom: 1px solid ${T.borderDefault};
`;
// The open tab: strong text over the brand underline.
const Tab = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  padding: 0 8px;
  border: none;
  background: transparent;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${T.textSecondary};
  white-space: nowrap;
  cursor: pointer;
  ${({ $active }) =>
    $active &&
    `font-weight: 600; color: ${T.textPrimary}; box-shadow: inset 0 -2px 0 ${T.brandHover};`}
  &:hover {
    color: ${T.textPrimary};
  }
`;
const TabPanel = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
`;
