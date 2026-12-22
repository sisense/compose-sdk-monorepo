import { useEffect, useMemo, useState } from 'react';
import { Trans } from 'react-i18next';

import { css } from '@emotion/react';
import styled from '@emotion/styled';

import { useCloseOnEscape } from '@/shared/hooks/use-close-on-escape';

import { type Placement, placeOnEdge } from '../core/anchor-position';
import {
  type AggregationOption,
  aggregationsForColumn,
  allItemsFor,
  defaultAggregationFor,
} from '../core/column-aggregations';
import { buildColumnGroups, isGroupOpen } from '../core/column-browser';
import { FUNCTION_GROUP_ORDER, searchCatalog } from '../core/function-catalog';
import { functionGroupLabel } from '../core/function-catalog-translation';
import { toSentenceCase } from '../core/sentence-case';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { useHoverIntent } from '../hooks/use-hover-intent';
import { boundsOf, usePopupFrame } from '../hooks/use-popup-frame';
import { tokens as T } from '../tokens';
import type { FormulaColumn, FunctionEntry, FunctionGroup, SharedFormula } from '../types';
import {
  AGG_MENU_TRIGGER_ATTR,
  AGG_MENU_WIDTH,
  AggregationMenu,
  aggregationMenuHeight,
} from './aggregation-menu';
import { scrollArea } from './common-styles';
import { FunctionCard } from './function-card';
import { HoverCard } from './hover-card';
import {
  ColumnTypeIcon,
  FxIcon,
  LineDownIcon,
  ManageIcon,
  SearchIcon,
  SearchOffIcon,
} from './icons';

/**
 * The Functions / Columns / Shared-formulas content of the modal's side panel. Pure presentational
 * lists driven by props.
 */

/** Props of `SearchBox`. */
interface SearchBoxProps {
  /** Hint shown while the field is empty. */
  placeholder: string;
  /** Current search text; the input is controlled. */
  value: string;
  /** Called with the new text on every keystroke. */
  onChange: (v: string) => void;
}

/**
 * Search field that heads every catalog list: a magnifier followed by a borderless input that
 * fills the rest of the row.
 *
 * @param props - The placeholder, the controlled value and its change handler.
 * @returns The search field.
 */
export function SearchBox(props: SearchBoxProps) {
  const { placeholder, value, onChange } = props;
  return (
    <SearchFrame>
      <SearchIcon color={T.textTertiary} />
      <SearchInput
        data-testid="csdk-formula-editor-search-input"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </SearchFrame>
  );
}

/** Props of `FunctionsList`. */
interface FunctionsListProps {
  /** Functions to list. */
  catalog: FunctionEntry[];
  /**
   * Search text; a function matches on its group, display name or keyword, and the matched run of
   * its keyword is
   * highlighted.
   */
  query: string;
  /** Called with the function's entry, as the list shows it, when its row is clicked. */
  onInsert: (entry: FunctionEntry) => void;
}

/**
 * Functions grouped by category; hovering a row reveals the function's card, which stays up while
 * the pointer is on it, so its pager can be used.
 *
 * @param props - The functions, the search text and the insert handler.
 * @returns The grouped list, or an empty state when nothing matches the query.
 */
export function FunctionsList(props: FunctionsListProps) {
  const { catalog, query, onInsert } = props;
  const { t, i18n } = useEditorTranslation();
  // Folded groups, as the Columns tables fold; a search opens them all (see `isGroupOpen`).
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set<string>());
  // A search shows every group open: a header pressed meanwhile would fold it for later, unseen.
  const toggleGroup = (group: string) => {
    if (query.trim() !== '') return;
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  };
  const { hovered, open, close, closeSoon, hold } = useHoverIntent<{
    entry: FunctionEntry;
    anchor: DOMRect;
  }>();
  const grouped = useMemo(() => {
    const groupLabel = (group: FunctionGroup) => functionGroupLabel(group, t);
    const filtered = searchCatalog(catalog, query, groupLabel);
    return FUNCTION_GROUP_ORDER.map((group) => ({
      group,
      label: groupLabel(group),
      entries: filtered.filter((e) => e.group === group),
    })).filter((s) => s.entries.length > 0);
  }, [catalog, query, t]);
  // Sentence case is English's: a translated name reads as its translator wrote it.
  const english = (i18n.resolvedLanguage ?? i18n.language ?? 'en').startsWith('en');
  // The card shows only while its function is listed. A search that takes the row away closes it,
  // so it does not come back at the old place when the row does.
  const shown = hovered && grouped.some((s) => s.entries.includes(hovered.entry)) ? hovered : null;
  useEffect(() => {
    if (hovered && !shown) close();
  }, [hovered, shown, close]);
  // Escape closes the card and nothing more: the editor around the list would go a level up, or close.
  useCloseOnEscape(close, shown !== null);

  if (grouped.length === 0) {
    return (
      <EmptyState>
        <SearchOffIcon size={26} color={T.borderStrong} />
        <EmptyTitle>
          <Trans
            t={t}
            i18n={i18n}
            i18nKey="formulaEditor.catalog.functions.noMatch"
            components={{ query: <QueryText key="query" text={query.trim()} /> }}
          />
        </EmptyTitle>
        <EmptyText>{t('formulaEditor.catalog.functions.noMatchHint')}</EmptyText>
      </EmptyState>
    );
  }

  return (
    <ListScroll>
      {grouped.map((section) => {
        const groupOpen = isGroupOpen(section.group, query, collapsed);
        return (
          <div key={section.group}>
            <TableHeader
              role="button"
              tabIndex={0}
              aria-expanded={groupOpen}
              onClick={() => toggleGroup(section.group)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  toggleGroup(section.group);
                }
              }}
            >
              <TableName>{section.label}</TableName>
              {groupOpen ? (
                <OpenGroupIcon size={16} color={T.textSecondary} />
              ) : (
                <ClosedGroupIcon size={12} color={T.textSecondary} />
              )}
            </TableHeader>
            {groupOpen &&
              section.entries.map((entry) => (
                <FunctionRow
                  key={entry.name}
                  type="button"
                  data-testid="csdk-formula-editor-function-row"
                  data-name={entry.name}
                  onClick={() => onInsert(entry)}
                  onMouseEnter={(e) =>
                    open({ entry, anchor: e.currentTarget.getBoundingClientRect() })
                  }
                  onMouseLeave={closeSoon}
                >
                  <FxGlyph size={16} color={T.textPrimary} />
                  {/* Just the function — the keyword you type. The descriptive name sits on the hover card. */}
                  <FunctionName>
                    <Highlighted name={entry.name} query={query} />
                  </FunctionName>
                  {/* Under a search the name shows too, the run that matched marked: `average` finds AVG
                  by what it is called. */}
                  <HoverName
                    data-hover-name
                    aria-hidden="true"
                    $shown={query.trim() !== '' && matchesName(entry, query)}
                  >
                    <Highlighted
                      name={english ? toSentenceCase(entry.displayName) : entry.displayName}
                      query={query}
                    />
                  </HoverName>
                </FunctionRow>
              ))}
          </div>
        );
      })}
      {shown && (
        <HoverCard
          anchor={shown.anchor}
          label={shown.entry.name}
          onMouseEnter={hold}
          onMouseLeave={closeSoon}
        >
          <FunctionCard key={shown.entry.name} entry={shown.entry} />
        </HoverCard>
      )}
    </ListScroll>
  );
}

/**
 * Whether a search matched the function by what it is called, not by its keyword — the only way
 * the row's keyword would not show the hit.
 *
 * @param entry - The function.
 * @param query - The search text.
 * @returns `true` when the name holds the search and the keyword does not.
 */
function matchesName(entry: FunctionEntry, query: string): boolean {
  const q = query.trim().toLowerCase();
  return !entry.name.toLowerCase().includes(q) && entry.displayName.toLowerCase().includes(q);
}

/** Props of `Highlighted`. */
interface HighlightedProps {
  /** Text to render. */
  name: string;
  /** Search text; its first case-insensitive occurrence in `name` is marked. */
  query: string;
}

/**
 * Highlights the run a search matched. Shared by every list in the panel, so a hit reads the same
 * whether it is a function, a column or a shared formula.
 *
 * @param props - The text to render and the search text to mark in it.
 * @returns The name with the matched run highlighted, or the plain name when nothing matches.
 */
function Highlighted(props: HighlightedProps) {
  const { name, query } = props;
  const q = query.trim().toLowerCase();
  const at = q ? name.toLowerCase().indexOf(q) : -1;
  if (at === -1) return <>{name}</>;
  return (
    <>
      {name.slice(0, at)}
      <Mark>{name.slice(at, at + q.length)}</Mark>
      {name.slice(at + q.length)}
    </>
  );
}

/** Props of `QueryText`. */
interface QueryTextProps {
  /** The search text. */
  text: string;
}

/**
 * The search text, bold, inside an empty state's sentence. A prop, not children: `Trans` replaces a
 * component's children with the tag's content in the dictionary, which is empty.
 *
 * @param props - The search text.
 * @returns The bold text.
 */
function QueryText(props: QueryTextProps) {
  return <EmptyQuery>{props.text}</EmptyQuery>;
}

/** Props of `TypeBadge`. */
interface TypeBadgeProps {
  /** Type of the column the badge stands for. */
  type: FormulaColumn['type'];
}

/**
 * 16px type badge: the design system's Text, Numerical or Date icon, as the Fx icon beside the
 * functions is 16px.
 *
 * @param props - The type of the column the badge stands for.
 * @returns The badge.
 */
export function TypeBadge(props: TypeBadgeProps) {
  const { type } = props;
  return (
    <TypeGlyph>
      <ColumnTypeIcon type={type} size={16} color={T.textPrimary} />
    </TypeGlyph>
  );
}

/** Props of `ColumnsList`. */
interface ColumnsListProps {
  /** Columns to browse, grouped by their `table`. */
  columns: FormulaColumn[];
  /** Search text; matches column and table names, and every group with a hit is shown expanded. */
  query: string;
  /**
   * Called with the column and the aggregation to insert: the column's default on a row click, or
   * the option picked from the row's menu. The column itself, since names repeat across tables.
   */
  onInsertAggregated: (column: FormulaColumn, option: AggregationOption) => void;
  /**
   * Whether a click inserts the column as it is and the row offers no aggregations: a calculated
   * dimension reads every column row by row, and Fusion offers only All items there.
   */
  rawOnly?: boolean;
}

/**
 * The Columns browser: columns grouped per table, groups collapsible, rows inserting their column
 * with a default aggregation on click or a chosen one from the row's menu.
 *
 * A row is a badge and a name at rest; the aggregation a click would insert, and the kebab that
 * opens the rest, appear only on hover — so an idle list stays a list of names.
 *
 * @param props - The columns, the search text and the insert handler.
 * @returns The grouped list with its aggregation menu, or an empty state when a search finds
 * nothing.
 */
export function ColumnsList(props: ColumnsListProps) {
  const { columns, query, onInsertAggregated, rawOnly } = props;
  const { t } = useEditorTranslation();
  const [aggMenu, setAggMenu] = useState<{
    column: FormulaColumn;
    key: string;
    trigger: HTMLElement;
    position: Placement;
  } | null>(null);
  const frame = usePopupFrame();
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set<string>());
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);

  const groups = useMemo(() => buildColumnGroups(columns, query, t), [columns, query, t]);
  const searching = query.trim() !== '';

  // A search shows every table open: a header pressed meanwhile would fold it for later, unseen.
  const toggleGroup = (table: string) => {
    if (searching) return;
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(table)) next.delete(table);
      else next.add(table);
      return next;
    });
  };

  /**
   * Opens the menu as a viewport-fixed popover, so the list's `overflow:auto` cannot clip it. It
   * hangs from its row inside the editor's frame: its top on the row's bottom edge, or its bottom on
   * the row's top edge when the frame has no room below, and its right edge on the ⋮'s.
   *
   * @param column - Column whose aggregations the menu lists.
   * @param key - Row identity (`table|column`); passing the open row's key closes the menu instead.
   * @param buttonEl - The row's kebab button; its row is its parent.
   */
  const openMenu = (column: FormulaColumn, key: string, buttonEl: HTMLElement) => {
    const groups = aggregationsForColumn(column);
    const button = buttonEl.getBoundingClientRect();
    const row = buttonEl.parentElement?.getBoundingClientRect() ?? button;
    setAggMenu((current) => {
      if (current?.key === key) return null;
      return {
        column,
        key,
        trigger: buttonEl,
        position: placeOnEdge(
          { top: row.top, bottom: row.bottom, left: button.left, right: button.right },
          { width: AGG_MENU_WIDTH, height: aggregationMenuHeight(groups) },
          frame.getBounds(),
          { align: 'end', screen: boundsOf(null) },
        ),
      };
    });
  };

  if (searching && groups.length === 0) {
    return (
      <EmptyState>
        <SearchOffIcon size={24} color={T.borderStrong} />
        <NoColumns>{t('formulaEditor.catalog.columns.noMatch')}</NoColumns>
      </EmptyState>
    );
  }

  return (
    <>
      <BrowserList>
        {groups.map((group) => {
          const open = isGroupOpen(group.table, query, collapsed);
          return (
            <div
              key={group.table}
              data-testid="csdk-formula-editor-column-group"
              data-name={group.table}
            >
              <TableHeader
                role="button"
                tabIndex={0}
                aria-expanded={open}
                onClick={() => toggleGroup(group.table)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    toggleGroup(group.table);
                  }
                }}
              >
                <TableName>{group.table}</TableName>
                {open ? (
                  <OpenGroupIcon size={16} color={T.textSecondary} />
                ) : (
                  <ClosedGroupIcon size={12} color={T.textSecondary} />
                )}
              </TableHeader>

              {open &&
                group.columns.map(({ column }) => {
                  // Column names repeat across tables, so the row identity must include the table.
                  const key = `${group.table}|${column.name}`;
                  const isOpen = aggMenu?.key === key;
                  const revealed = hoveredRow === key || isOpen;
                  const fallback = rawOnly ? allItemsFor(column) : defaultAggregationFor(column);
                  return (
                    <ColumnRow
                      key={key}
                      role="button"
                      tabIndex={0}
                      data-testid="csdk-formula-editor-column-row"
                      data-name={column.name}
                      $revealed={revealed}
                      onClick={() => onInsertAggregated(column, fallback)}
                      onKeyDown={(event) => {
                        // Keys on the row's own menu button are the button's.
                        if (event.target !== event.currentTarget) return;
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onInsertAggregated(column, fallback);
                        }
                      }}
                      // Focus reveals the row like a hover does, so its menu button is reachable.
                      onFocus={() => setHoveredRow(key)}
                      onBlur={(event) => {
                        if (event.currentTarget.contains(event.relatedTarget)) return;
                        setHoveredRow((c) => (c === key ? null : c));
                      }}
                      onMouseEnter={() => setHoveredRow(key)}
                      onMouseLeave={() => setHoveredRow((c) => (c === key ? null : c))}
                    >
                      <TypeBadge type={column.type} />
                      <ColumnName>
                        <Highlighted name={column.name} query={query} />
                      </ColumnName>
                      {/*
                        One button holds the aggregation's name and its mark, so they share one hover
                        and one press. Always mounted, only hidden: rendering it on hover meant the
                        pointer moving onto it could drop the row hover and UNMOUNT it mid-click, so
                        the menu never opened. Keeping it mounted also fixes the row height changing
                        on hover. A calculated dimension has nothing to pick, so it has the name
                        alone.
                      */}
                      {rawOnly ? (
                        revealed && <Hint>{fallback.name}</Hint>
                      ) : (
                        <AggTrigger
                          type="button"
                          aria-label={t('formulaEditor.catalog.columns.aggregationsFor', {
                            table: group.table,
                            column: column.name,
                            interpolation: { escapeValue: false },
                          })}
                          aria-haspopup="menu"
                          tabIndex={revealed ? 0 : -1}
                          {...{ [AGG_MENU_TRIGGER_ATTR]: '' }}
                          $revealed={revealed}
                          $open={isOpen}
                          onClick={(event) => {
                            event.stopPropagation();
                            openMenu(column, key, event.currentTarget);
                          }}
                        >
                          <TriggerInner data-agg-name>
                            <TriggerLabel data-agg-label>{fallback.name}</TriggerLabel>
                          </TriggerInner>
                        </AggTrigger>
                      )}
                    </ColumnRow>
                  );
                })}
            </div>
          );
        })}
      </BrowserList>

      {aggMenu && (
        <>
          <AggBackdrop
            onMouseDown={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setAggMenu(null);
            }}
          />
          <AggregationMenu
            groups={aggregationsForColumn(aggMenu.column)}
            position={aggMenu.position}
            trigger={aggMenu.trigger}
            onSelect={(option) => {
              onInsertAggregated(aggMenu.column, option);
              setAggMenu(null);
            }}
            onClose={() => setAggMenu(null)}
          />
        </>
      )}
    </>
  );
}

/** Props of `SharedList`. */
interface SharedListProps {
  /** Shared formulas to list. */
  savedFormulas: SharedFormula[];
  /** Search text; filters by formula name, and the matched run is highlighted. */
  query: string;
  /** Called with the formula when its row is clicked, or its name is pressed from the keyboard. */
  onInsert: (f: SharedFormula) => void;
  /**
   * Opens Manage for the formula. Rows get the Manage button only when this is set and the formula
   * has an `oid`.
   */
  onManage?: (f: SharedFormula) => void;
  /** Row hover — drives the details tooltip. Called with `null` when the pointer leaves. */
  onHoverRow?: (f: SharedFormula | null, rect?: DOMRect) => void;
  /**
   * Name of the formula being edited: its row is greyed and marked "Editing", and cannot be
   * inserted, since a formula cannot contain itself.
   */
  activeName?: string;
}

/**
 * Shared formulas as an fx list. Per the management design the row stays a plain name at rest —
 * no icons, no usage label — and one borderless Manage button appears while the row is hovered or
 * has the focus. A click on the rest of the row inserts the formula.
 *
 * @param props - The formulas, the search text, and the insert, manage and hover handlers.
 * @returns The list, with a hint in place of rows when nothing is listed.
 */
export function SharedList(props: SharedListProps) {
  const { savedFormulas, query, onInsert, onManage, onHoverRow, activeName } = props;
  const { t, i18n } = useEditorTranslation();
  const [hovered, setHovered] = useState<string | null>(null);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return savedFormulas;
    return savedFormulas.filter((f) => f.name.toLowerCase().includes(q));
  }, [savedFormulas, query]);

  return (
    <ListScroll>
      {filtered.length === 0 && (
        <EmptyHint>
          {savedFormulas.length === 0 ? (
            t('formulaEditor.catalog.shared.none')
          ) : (
            <Trans
              t={t}
              i18n={i18n}
              i18nKey="formulaEditor.catalog.shared.noMatch"
              components={{ query: <QueryText key="query" text={query.trim()} /> }}
            />
          )}
        </EmptyHint>
      )}
      {filtered.map((f) => {
        const key = f.oid ?? f.name;
        const isActive = activeName === f.name;
        const isHovered = hovered === key;
        const canManage = Boolean(onManage && f.oid);
        return (
          <SharedRow
            key={key}
            $active={isActive}
            $hovered={isHovered}
            data-testid="csdk-formula-editor-shared-formula-row"
            data-name={f.name}
            // A pointer convenience: the whole row inserts and opens the card, as a column or
            // function row does, its icon and edges included. The name's button is the control for
            // the keyboard and screen readers, so Manage stays its sibling, not inside a button.
            onClick={() => {
              if (!isActive) onInsert(f);
            }}
            onMouseEnter={(event) => {
              setHovered(key);
              // The formula under edit has no card, as before.
              if (!isActive) onHoverRow?.(f, event.currentTarget.getBoundingClientRect());
            }}
            onMouseLeave={() => {
              setHovered((current) => (current === key ? null : current));
              onHoverRow?.(null);
            }}
            // Focus reveals the row like a hover does, so its Manage button is reachable from the
            // keyboard.
            onFocus={() => setHovered(key)}
            onBlur={(event) => {
              if (event.currentTarget.contains(event.relatedTarget)) return;
              setHovered((current) => (current === key ? null : current));
            }}
          >
            <FxGlyph size={16} color={isActive ? T.textSecondary : T.textPrimary} />
            {/* No handler of its own: its click, from the pointer or Enter and Space, reaches the
                row's. A formula under edit cannot be inserted into itself. */}
            <SharedName type="button" disabled={isActive}>
              <Highlighted name={f.name} query={query} />
            </SharedName>
            {isActive && <EditingLabel>{t('formulaEditor.catalog.shared.editing')}</EditingLabel>}
            {canManage && (
              <RowKebab
                type="button"
                // Always laid out, only shown on hover: toggling presence changed the row height
                // and made the list jump under the pointer.
                $revealed={isHovered}
                title={t('formulaEditor.common.manage')}
                aria-label={t('formulaEditor.catalog.shared.manageFormula', {
                  name: f.name,
                  interpolation: { escapeValue: false },
                })}
                onClick={(event) => {
                  event.stopPropagation();
                  onManage?.(f);
                }}
              >
                <ManageIcon size={16} color={T.textPrimary} weight={1.6} />
              </RowKebab>
            )}
          </SharedRow>
        );
      })}
    </ListScroll>
  );
}

/** The list's hover tint — a translucent tint of the text colour, so it shows on any surface. */
const ROW_HOVER_TINT = T.hover;
export const BUTTON_HOVER_TINT = T.hoverStrong;

const SearchFrame = styled.div`
  /* Fills the row it sits in. */
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 28px;
  /* More room before the magnifier than after the text. */
  padding: 0 5px 0 10px;
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusS};
  background: ${T.bgPrimary};
  &:hover {
    border-color: ${T.borderHover};
  }
  &:focus-within {
    border-color: ${T.borderFocus};
  }
`;
const SearchInput = styled.input`
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.textPrimary};
  background: transparent;
`;
const ListScroll = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  /* No top padding: the search row above and each section label's own spacing already part them. */
  padding: 0 0 6px;
  ${scrollArea}
`;
const rowCss = css`
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  /* A shared-formula row is a div, not a button: without this its padding adds to the full width,
     and in the small rail the row overflowed the list and clipped its Manage button. */
  box-sizing: border-box;
  /* Matches a column row exactly, so every list in the panel has the same rhythm. */
  height: 30px;
  /* Inset from the panel's edges, so a row's hover fill is a rounded chip, not a full-width band:
     the 8px margin and 6px padding put the text where a 14px padding would. */
  width: calc(100% - 16px);
  margin: 0 8px;
  padding: 0 6px;
  border-radius: ${T.radiusS};
  border: none;
  background: transparent;
  cursor: pointer;
  font-family: ${T.fontUi};
  font-size: 13px;
  color: ${T.textPrimary};
`;
const FunctionRow = styled.button`
  ${rowCss}
  &:hover {
    background: ${ROW_HOVER_TINT};
  }
  /* Two rules, not one list: Fusion's style scoping drops a rule whose selector list nests. */
  &:hover [data-hover-name] {
    display: block;
  }
  &:focus-visible [data-hover-name] {
    display: block;
  }
`;
// The function's own name, in grey at the row's end, shown only under the pointer or the focus: the
// keyword is what is typed, this is what it is called.
const HoverName = styled.span<{ $shown: boolean }>`
  display: ${({ $shown }) => ($shown ? 'block' : 'none')};
  flex: none;
  max-width: 50%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-size: 11px;
  color: ${T.textSecondary};
`;
// The formula being edited is in secondary text — its icon, name and Editing; a hovered row is tinted.
const SharedRow = styled.div<{ $active: boolean; $hovered: boolean }>`
  ${rowCss}
  background: ${({ $active, $hovered }) => (!$active && $hovered ? ROW_HOVER_TINT : 'transparent')};
  ${({ $active }) => $active && `color: ${T.textSecondary}; cursor: default;`}
`;
/** Marks the row of the formula being edited. */
const EditingLabel = styled.span`
  flex: none;
  font-family: ${T.fontUi};
  font-size: 11px;
  color: ${T.textSecondary};
  white-space: nowrap;
`;
/** The name fills the row; the row itself carries the click and provides the padding. */
const SharedName = styled.button`
  flex: 1;
  min-width: 0;
  padding: 0;
  border: none;
  background: transparent;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font: inherit;
  color: inherit;
  cursor: pointer;
  &:disabled {
    cursor: default;
  }
`;
const FunctionName = styled.span`
  flex: 1;
  min-width: 0;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontCode};
  /* Shown in capitals, as functions are written in a formula; what a click inserts is unchanged. */
  text-transform: uppercase;
`;
const FxGlyph = styled(FxIcon)`
  flex: none;
`;
const AggBackdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1500;
`;

// --- Columns browser, transcribed from the design's `ColumnsBrowser` component ---

const BrowserList = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  /* Reserves the scrollbar so rows do not shift when the list becomes scrollable. */
  scrollbar-gutter: stable;
  /* Same as the Functions list: nothing above, a little below. */
  padding: 0 0 6px;
  ${scrollArea}
`;
const EmptyState = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 20px 28px;
  text-align: center;
  font-family: ${T.fontUi};
`;
const EmptyTitle = styled.div`
  font-size: 13px;
  line-height: 19px;
  color: ${T.textPrimary};
`;
const EmptyQuery = styled.strong`
  font-weight: 600;
`;
const EmptyText = styled.div`
  font-size: 11px;
  line-height: 17px;
  color: ${T.textSecondary};
`;
const NoColumns = styled.div`
  font-size: 13px;
  color: ${T.textDisabled};
`;
const TableHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 7px;
  /* A fixed band, its label centred — the header is a button with a hover fill, so it needs the
     same space above and below. The right inset centres the chevron over the rows' ⋮. */
  min-height: 26px;
  box-sizing: border-box;
  margin: 0 8px;
  border-radius: ${T.radiusS};
  padding: 0 12px 0 6px;
  background: transparent;
  cursor: pointer;
  &:hover {
    background: ${ROW_HOVER_TINT};
  }
`;
const OpenGroupIcon = styled(LineDownIcon)`
  flex: none;
`;
const ClosedGroupIcon = styled(LineDownIcon)`
  flex: none;
  transform: rotate(-90deg);
`;
const TableName = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  /* A section heading's label: a table here, a group in the Functions list. */
  font-family: ${T.fontUi};
  font-size: 11px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${T.textTertiary};
`;
// Tinted while hovered, focused or with its menu open: the same moments that reveal its ⋮.
const ColumnRow = styled.div<{ $revealed: boolean }>`
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 30px;
  /* Not indented: the badge starts where the table name above does. Inset like every list row, so
     the hover fill is a rounded chip and the ⋮ lands in the same place in every section. */
  margin: 0 8px;
  padding: 0 6px;
  border-radius: ${T.radiusS};
  cursor: pointer;
  background: ${({ $revealed }) => ($revealed ? ROW_HOVER_TINT : 'transparent')};
`;
const TypeGlyph = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  flex: none;
  color: ${T.textPrimary};
`;
const ColumnName = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  color: ${T.textPrimary};
`;
/** What a plain click will insert, revealed on row hover. */
const Hint = styled.span`
  flex: none;
  font-family: ${T.fontDisplay};
  font-size: 11px;
  color: ${T.textPrimary};
  white-space: nowrap;
`;
/** The matched run inside a column name. */
const Mark = styled.span`
  background: ${T.brand};
  border-radius: 4px;
`;
// Borderless, transparent; only its own hover — or its open menu — tints it. Pulled to the row's
// inner edge; shared by every list so the ⋮ is always in the same spot. Always laid out, shown only
// while its row is revealed, or while it has the focus: hidden, it would drop the focus.
// The column row's aggregation: its name and its math mark as one button — no tint of its
// own, the row's hover is all there is. Kept off the row's edge by its own padding.
const AggTrigger = styled.button<{ $revealed: boolean; $open?: boolean }>`
  flex: none;
  height: 24px;
  padding: 0 6px 0 8px;
  display: flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: transparent;
  cursor: pointer;
  visibility: ${({ $revealed }) => ($revealed ? 'visible' : 'hidden')};
  &:focus {
    visibility: visible;
  }
  /* Under the pointer the name reads as a control: it takes the ink; its dashed line stays as it is. */
  &:hover [data-agg-label] {
    color: ${T.textPrimary};
  }
  &:focus-visible {
    outline: none;
    box-shadow: ${T.focusRing};
    border-radius: 4px;
  }
`;
// The aggregation's name with a dashed line under it: it says the name can be changed.
const TriggerInner = styled.span`
  display: inline-flex;
  align-items: center;
  padding-bottom: 1px;
  border-bottom: 1px dashed ${T.borderStrong};
`;
const TriggerLabel = styled.span`
  font-family: ${T.fontDisplay};
  font-size: 11px;
  color: ${T.textSecondary};
  white-space: nowrap;
`;
const RowKebab = styled.button<{ $revealed: boolean; $open?: boolean }>`
  position: relative;
  width: 24px;
  height: 24px;
  flex: none;
  border: 0;
  background: ${({ $open }) => ($open ? BUTTON_HOVER_TINT : 'transparent')};
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  /* Into the row's 6px padding by 3px, so its square is 3px from the row's end, as from its top and
     bottom (a 24px button in a 30px row). */
  margin-right: -3px;
  visibility: ${({ $revealed }) => ($revealed ? 'visible' : 'hidden')};
  &:focus {
    visibility: visible;
  }
  &:hover {
    background: ${BUTTON_HOVER_TINT};
  }
`;
const EmptyHint = styled.div`
  padding: 8px 14px;
  font-family: ${T.fontUi};
  font-size: 11px;
  color: ${T.textTertiary};
`;
