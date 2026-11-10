/* eslint-disable i18next/no-literal-string -- design impl: user-facing strings pending i18n wiring */
import { useEffect, useMemo, useRef, useState } from 'react';

import { css } from '@emotion/react';
import styled from '@emotion/styled';

import { placeBesideRow } from '../core/anchor-position';
import {
  type AggregationOption,
  aggregationsForColumn,
  defaultAggregationFor,
} from '../core/column-aggregations';
import { buildColumnGroups, columnGlyph, isGroupOpen } from '../core/column-browser';
import {
  FUNCTION_GROUP_LABEL,
  FUNCTION_GROUP_ORDER,
  searchCatalog,
} from '../core/function-catalog';
import { exampleText } from '../engine/codemirror/function-hover';
import { useHoverIntent } from '../hooks/use-hover-intent';
import { tokens as T } from '../tokens';
import type { FormulaColumn, FunctionEntry, SharedFormula } from '../types';
import {
  AGG_MENU_TRIGGER_ATTR,
  AGG_MENU_WIDTH,
  AggregationMenu,
  aggregationMenuHeight,
  aggregationMenuReach,
} from './aggregation-menu';
import { scrollArea } from './common-styles';
import { FormulaText } from './formula-text';
import { HoverCard, HoverCardHeader, HoverCardOverline, HoverCardTitle } from './hover-card';
import {
  CalendarIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  MenuDotsIcon,
  SearchIcon,
  SearchOffIcon,
  TableIcon,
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
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </SearchFrame>
  );
}

/** Props of `FunctionSignatureCard`. */
interface FunctionSignatureCardProps {
  /** Catalog entry whose signatures, description and example the card shows. */
  entry: FunctionEntry;
  /** Bounding rect of the hovered row; the card is placed against it. */
  anchor: DOMRect;
}

/**
 * The hover on a function row: **signature**, **description**, **example**, always in that order,
 * with the keyword split from its parameters as Fusion splits it at the first bracket. Two additions
 * to Fusion — the group, and the forms the function takes.
 *
 * A function whose forms mean genuinely different things (`MIN`: smallest number, earliest date,
 * smallest aggregate per group) repeats the block per form instead.
 *
 * @param props - The function to describe and the rect of its hovered row.
 * @returns The signature card.
 */
function FunctionSignatureCard(props: FunctionSignatureCardProps) {
  const { entry, anchor } = props;
  const group = FUNCTION_GROUP_LABEL[entry.group];
  const forms = entry.signatures.length;
  const perForm = entry.signatures.some((signature) => signature.description);
  const meta = forms > 1 ? `${group} · ${forms} forms` : group;

  if (perForm) {
    return (
      <HoverCard anchor={anchor}>
        <FormsHeader>
          <FormsTitle>{entry.displayName}</FormsTitle>
          <Meta>{meta}</Meta>
        </FormsHeader>
        {entry.signatures.map((signature) => (
          <FormRow key={signature.params}>
            <FormSignature>
              <FormulaText text={`${entry.name} ${signature.params}`} notation />
            </FormSignature>
            <FormDescription>{signature.description}</FormDescription>
          </FormRow>
        ))}
      </HoverCard>
    );
  }

  return (
    <HoverCard anchor={anchor}>
      <HoverCardHeader>
        <TitleLine>
          <HoverCardTitle as="span">{entry.name}</HoverCardTitle>
          <Meta>{meta}</Meta>
        </TitleLine>
        {entry.signatures.map((signature) => (
          <ParamsLine key={signature.params}>
            <FormulaText text={signature.params} notation />
          </ParamsLine>
        ))}
      </HoverCardHeader>
      <CardBody>
        <div>
          <HoverCardOverline>Description</HoverCardOverline>
          <Description>{entry.description}</Description>
          {entry.note && <Note>{entry.note}</Note>}
          {entry.scopeOnly && <ScopePill>Works only inside a scope</ScopePill>}
        </div>
        <div>
          <HoverCardOverline>Example</HoverCardOverline>
          <ParamsLine>
            <FormulaText text={exampleText(entry)} />
          </ParamsLine>
        </div>
      </CardBody>
    </HoverCard>
  );
}

/** Props of `FunctionsList`. */
interface FunctionsListProps {
  /** Functions to list. */
  catalog: FunctionEntry[];
  /**
   * Search text; a function matches on its group, display name or keyword, and the matched run is
   * highlighted.
   */
  query: string;
  /** Called with the function's keyword when its row is clicked. */
  onInsert: (name: string) => void;
}

/**
 * Functions grouped by category; hovering a row reveals its signature card.
 *
 * @param props - The functions, the search text and the insert handler.
 * @returns The grouped list, or an empty state when nothing matches the query.
 */
export function FunctionsList(props: FunctionsListProps) {
  const { catalog, query, onInsert } = props;
  const { hovered, open, close } = useHoverIntent<{ entry: FunctionEntry; anchor: DOMRect }>();
  const grouped = useMemo(() => {
    const filtered = searchCatalog(catalog, query);
    return FUNCTION_GROUP_ORDER.map((group) => ({
      group,
      label: FUNCTION_GROUP_LABEL[group],
      entries: filtered.filter((e) => e.group === group),
    })).filter((s) => s.entries.length > 0);
  }, [catalog, query]);

  if (grouped.length === 0) {
    return (
      <EmptyState>
        <SearchOffIcon size={26} color={T.borderStrong} />
        <EmptyTitle>
          No function matches <EmptyQuery>{query.trim()}</EmptyQuery>
        </EmptyTitle>
        <EmptyText>Search covers the function name, its keyword and its group.</EmptyText>
      </EmptyState>
    );
  }

  return (
    <ListScroll>
      {grouped.map((section) => (
        <div key={section.group}>
          <GroupLabel>{section.label}</GroupLabel>
          {section.entries.map((entry) => (
            <FunctionRow
              key={entry.name}
              type="button"
              onClick={() => onInsert(entry.name)}
              onMouseEnter={(e) => open({ entry, anchor: e.currentTarget.getBoundingClientRect() })}
              onMouseLeave={close}
            >
              <FxBadge>fx</FxBadge>
              <FunctionName>
                <Highlighted name={entry.displayName} query={query} />
              </FunctionName>
              {/* The keyword is what you type, and the names hide it: the list says Average, the
                  formula wants Avg — and DupCount, Sqrt, MnDiff are unguessable without it. */}
              <Keyword>
                <Highlighted name={entry.name} query={query} />
              </Keyword>
            </FunctionRow>
          ))}
        </div>
      ))}
      {hovered && <FunctionSignatureCard entry={hovered.entry} anchor={hovered.anchor} />}
    </ListScroll>
  );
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

/** Props of `TypeBadge`. */
interface TypeBadgeProps {
  /** Type of the column the badge stands for. */
  type: FormulaColumn['type'];
}

/**
 * 16px type badge: a monospaced mark for text/numeric, a calendar for dates.
 *
 * @param props - The type of the column the badge stands for.
 * @returns The badge.
 */
function TypeBadge(props: TypeBadgeProps) {
  const { type } = props;
  return (
    <TypeGlyph>
      {type === 'datetime' ? <CalendarIcon size={10} color="#6D737D" /> : columnGlyph(type)}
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
   * Bumped by the panel's collapse-all control. Each change expands every group when any is
   * collapsed, and collapses them all otherwise.
   */
  collapseAllSignal?: number;
}

/**
 * The Columns browser: columns grouped per table, groups collapsible, rows inserting their column
 * with a default aggregation on click or a chosen one from the row's menu.
 *
 * A row is a badge and a name at rest; the aggregation a click would insert, and the kebab that
 * opens the rest, appear only on hover — so an idle list stays a list of names.
 *
 * @param props - The columns, the search text, the insert handler and the collapse-all signal.
 * @returns The grouped list with its aggregation menu, or an empty state when a search finds
 * nothing.
 */
export function ColumnsList(props: ColumnsListProps) {
  const { columns, query, onInsertAggregated, collapseAllSignal } = props;
  const [aggMenu, setAggMenu] = useState<{
    column: FormulaColumn;
    key: string;
    top: number;
    left: number;
  } | null>(null);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set<string>());
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);

  const groups = useMemo(() => buildColumnGroups(columns, query), [columns, query]);
  const searching = query.trim() !== '';

  const collapseHandled = useRef<number | undefined>(collapseAllSignal);
  useEffect(() => {
    // The signal starts at 0, so without this the mount run would collapse every group.
    if (collapseAllSignal === undefined || collapseAllSignal === collapseHandled.current) return;
    collapseHandled.current = collapseAllSignal;
    setCollapsed((current) =>
      current.size > 0 ? new Set<string>() : new Set(groups.map((group) => group.table)),
    );
    // Reacts to the control being pressed, never to the groups changing underneath.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collapseAllSignal]);

  const toggleGroup = (table: string) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(table)) next.delete(table);
      else next.add(table);
      return next;
    });

  /**
   * Opens the menu as a viewport-fixed popover, so the list's `overflow:auto` cannot clip it — placed
   * like the shared formulas' row menu: right of the ⋮ with its first item level with the row when
   * that fits (the Time submenu included), otherwise below the ⋮.
   *
   * @param column - Column whose aggregations the menu lists.
   * @param key - Row identity (`table|column`); passing the open row's key closes the menu instead.
   * @param buttonEl - The row's kebab button, whose rect the menu is placed against.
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
        ...placeBesideRow(
          row,
          button,
          { width: AGG_MENU_WIDTH, height: aggregationMenuHeight(groups) },
          { width: window.innerWidth, height: window.innerHeight },
          aggregationMenuReach(groups),
        ),
      };
    });
  };

  if (searching && groups.length === 0) {
    return (
      <EmptyState>
        <SearchOffIcon size={24} color={T.borderStrong} />
        <NoColumns>No columns found</NoColumns>
      </EmptyState>
    );
  }

  return (
    <>
      <BrowserList>
        {groups.map((group) => {
          const open = isGroupOpen(group.table, query, collapsed);
          return (
            <div key={group.table}>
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
                {open ? (
                  <OpenGroupIcon size={12} color={T.textSecondary} />
                ) : (
                  <ClosedGroupIcon size={12} color={T.textSecondary} />
                )}
                <TableGlyph size={13} color={T.textSecondary} />
                <TableName>{group.table}</TableName>
              </TableHeader>

              {open &&
                group.columns.map(({ column }) => {
                  // Column names repeat across tables, so the row identity must include the table.
                  const key = `${group.table}|${column.name}`;
                  const isOpen = aggMenu?.key === key;
                  const revealed = hoveredRow === key || isOpen;
                  const fallback = defaultAggregationFor(column);
                  return (
                    <ColumnRow
                      key={key}
                      role="button"
                      tabIndex={0}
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
                      {revealed && <Hint>{fallback.name}</Hint>}
                      {/*
                        Always mounted, only hidden: rendering it on hover meant the pointer moving
                        onto it could drop the row hover and UNMOUNT it mid-click, so the menu never
                        opened. Keeping it mounted also fixes the row height changing on hover.
                      */}
                      <RowKebab
                        type="button"
                        aria-label={`Aggregations for ${group.table} ${column.name}`}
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
                        <MenuDotsIcon size={13} color={T.iconPrimary} />
                      </RowKebab>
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
            position={{ top: aggMenu.top, left: aggMenu.left }}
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
  /** Called with the formula when its name is clicked. */
  onInsert: (f: SharedFormula) => void;
  /**
   * Called with the formula, the ⋯ button's rect and the row's when that button is clicked. Rows
   * get the button only when this is set and the formula has an `oid`.
   */
  onOpenMenu?: (f: SharedFormula, rect: DOMRect, row: DOMRect) => void;
  /** Row hover — drives the details tooltip. Called with `null` when the pointer leaves. */
  onHoverRow?: (f: SharedFormula | null, rect?: DOMRect) => void;
  /**
   * Name of the formula under edit, highlighted the way the design marks the active row. Its row
   * cannot be inserted, since a formula cannot contain itself.
   */
  activeName?: string;
  /**
   * Keeps the ⋯ button visible while its menu is open. Holds the row's key: the formula's `oid`,
   * else its name.
   */
  menuOpenFor?: string;
}

/**
 * Shared formulas as an fx list. Per the management design the row stays a plain name at rest —
 * no icons, no usage label — and a single borderless ⋯ button appears on hover carrying every
 * action. `onOpenMenu` receives the button's rect so the menu can escape this scroll container, and
 * the row's, which the menu — and Where used or Delete after it — opens level with on the right.
 *
 * @param props - The formulas, the search text, and the insert, menu and hover handlers.
 * @returns The list, with a hint in place of rows when nothing is listed.
 */
export function SharedList(props: SharedListProps) {
  const { savedFormulas, query, onInsert, onOpenMenu, onHoverRow, activeName, menuOpenFor } = props;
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
            'No shared formulas yet.'
          ) : (
            <>
              No shared formula matches <EmptyQuery>{query.trim()}</EmptyQuery>
            </>
          )}
        </EmptyHint>
      )}
      {filtered.map((f) => {
        const key = f.oid ?? f.name;
        const isActive = activeName === f.name;
        const isHovered = hovered === key || menuOpenFor === key;
        const canManage = Boolean(onOpenMenu && f.oid);
        return (
          <SharedRow
            key={key}
            $active={isActive}
            $hovered={isHovered}
            onMouseEnter={() => setHovered(key)}
            onMouseLeave={() => setHovered((current) => (current === key ? null : current))}
            // Focus reveals the row like a hover does, so its ⋯ is reachable from the keyboard and
            // can take the focus back from its menu.
            onFocus={() => setHovered(key)}
            onBlur={(event) => {
              if (event.currentTarget.contains(event.relatedTarget)) return;
              setHovered((current) => (current === key ? null : current));
            }}
          >
            <FxBadge>fx</FxBadge>
            <SharedName
              type="button"
              // A formula under edit cannot be inserted into itself.
              disabled={isActive}
              onClick={() => onInsert(f)}
              onMouseEnter={(event) =>
                onHoverRow?.(
                  f,
                  (
                    event.currentTarget.parentElement ?? event.currentTarget
                  ).getBoundingClientRect(),
                )
              }
              onMouseLeave={() => onHoverRow?.(null)}
            >
              <Highlighted name={f.name} query={query} />
            </SharedName>
            {canManage && (
              <RowKebab
                type="button"
                // Always laid out, only shown on hover: toggling presence changed the row height
                // and made the list jump under the pointer.
                $revealed={isHovered}
                title="More"
                aria-label={`Actions for ${f.name}`}
                aria-haspopup="menu"
                onClick={(event) =>
                  onOpenMenu?.(
                    f,
                    event.currentTarget.getBoundingClientRect(),
                    // The row: opened on the right, the menu (then Where used or Delete) is level with it.
                    (
                      event.currentTarget.parentElement ?? event.currentTarget
                    ).getBoundingClientRect(),
                  )
                }
              >
                <MenuDotsIcon size={13} color={T.iconPrimary} />
              </RowKebab>
            )}
          </SharedRow>
        );
      })}
    </ListScroll>
  );
}

/** The list's hover tint — 4% on a row, 10% on a kebab (per the Columns spec). */
const ROW_HOVER_TINT = 'rgba(19,29,36,0.04)';
export const BUTTON_HOVER_TINT = 'rgba(19,29,36,0.10)';

const SearchFrame = styled.div`
  /* Fills the row it sits in, so the collapse-all control never squeezes it. */
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 0 10px;
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusS};
  background: ${T.bgPrimary};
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
const GroupLabel = styled.div`
  padding: 6px 14px 2px;
  font-family: ${T.fontUi};
  font-size: 11px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${T.textTertiary};
`;
const ListScroll = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 6px 0;
  ${scrollArea}
`;
const rowCss = css`
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  /* A shared-formula row is a div, not a button: without this its padding adds to the full width,
     and in the small rail the row overflowed the list and clipped its ⋯ button. */
  box-sizing: border-box;
  /* Matches a column row exactly, so every list in the panel has the same rhythm. */
  height: 30px;
  padding: 0 14px;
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
`;
// The formula under edit is marked; a hovered row, or one with its menu open, is tinted.
const SharedRow = styled.div<{ $active: boolean; $hovered: boolean }>`
  ${rowCss}
  background: ${({ $active, $hovered }) =>
    $active ? T.brand : $hovered ? ROW_HOVER_TINT : 'transparent'};
  ${({ $active }) => $active && 'font-weight: 600;'}
`;
/** The name fills the row and carries the insert click; the row itself provides the padding. */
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
/** The grey band a multi-form function's card opens with. */
const FormsHeader = styled.div`
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 9px 12px;
  background: ${T.bgSubtle};
  border-bottom: 1px solid ${T.borderSubtle};
  font-family: ${T.fontUi};
`;
const FormsTitle = styled.span`
  flex: 1;
  font-weight: 600;
  font-size: 12.5px;
  color: ${T.textStrong};
`;
const FormRow = styled.div`
  padding: 9px 12px;
  border-bottom: 1px solid ${T.bgSunken};
  font-family: ${T.fontUi};
  color: ${T.textPrimary};
`;
const FormSignature = styled.div`
  font-family: ${T.fontCode};
  font-size: 12.5px;
  color: ${T.textPrimary};
`;
const FormDescription = styled.div`
  margin-top: 4px;
  font-size: 12px;
  line-height: 17px;
`;
const TitleLine = styled.div`
  display: flex;
  align-items: baseline;
  gap: 8px;
`;
/** The group, and how many forms the function takes. */
const Meta = styled.span`
  flex: none;
  font-family: ${T.fontUi};
  font-size: 10.5px;
  line-height: 15px;
  color: ${T.textDisabled};
`;
const ParamsLine = styled.div`
  margin-top: 3px;
  font-family: ${T.fontCode};
  font-size: 11.5px;
  line-height: 17px;
  color: ${T.textPrimary};
`;
const CardBody = styled.div`
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  font-family: ${T.fontUi};
  color: ${T.textPrimary};
`;
const Description = styled.div`
  margin-top: 3px;
  font-size: 12.5px;
  line-height: 18px;
`;
const Note = styled.div`
  margin-top: 4px;
  font-size: 11.5px;
  line-height: 17px;
  color: ${T.textSecondary};
`;
/** Says a function is meaningless on its own — `Prev`, `Next`, `Now`. */
const ScopePill = styled.div`
  display: inline-flex;
  align-items: center;
  margin-top: 5px;
  height: 20px;
  padding: 0 8px;
  border-radius: 999px;
  background: ${T.syntaxFieldBg};
  border: 1px solid ${T.syntaxFieldBorder};
  font-size: 11px;
  line-height: 1;
  color: ${T.syntaxField};
`;
const FunctionName = styled.span`
  flex: 1;
  min-width: 0;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
/** The keyword you actually type, trailing the name it hides behind. */
const Keyword = styled.span`
  flex: none;
  font-family: ${T.fontCode};
  font-size: 11px;
  color: ${T.textDisabled};
`;
const FxBadge = styled.span`
  width: 16px;
  font-family: ${T.fontUi};
  font-weight: 700;
  font-style: italic;
  font-size: 12px;
  color: ${T.textTertiary};
  flex-shrink: 0;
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
  font-size: 11.5px;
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
  height: 28px;
  /* Same white ground as the rows: no fill, no rule. */
  padding: 0 18px 0 10px;
  background: transparent;
  cursor: pointer;
  &:hover {
    background: ${ROW_HOVER_TINT};
  }
`;
const OpenGroupIcon = styled(ChevronDownIcon)`
  flex: none;
`;
const ClosedGroupIcon = styled(ChevronRightIcon)`
  flex: none;
`;
const TableGlyph = styled(TableIcon)`
  flex: none;
`;
const TableName = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  /* Same size and weight as a column row — a table is a heading by position, not emphasis. */
  font-size: 13px;
  color: ${T.textStrong};
`;
// Tinted while hovered, focused or with its menu open: the same moments that reveal its ⋮.
const ColumnRow = styled.div<{ $revealed: boolean }>`
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  height: 30px;
  /* 28px inset aligns the badge under the group chevron. The right inset matches the other lists'
     rows so the ⋮ lands in the same place in every section. */
  padding: 0 14px 0 28px;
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
  border-radius: 3px;
  background: ${T.bgSunken};
  color: #6d737d;
  font-family: ${T.fontCode};
  font-size: 10px;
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
  color: ${T.textDisabled};
  white-space: nowrap;
`;
/** The matched run inside a column name. */
const Mark = styled.span`
  background: ${T.brand};
  border-radius: 2px;
`;
// Borderless, transparent; only its own hover — or its open menu — tints it. Pulled to the row's
// inner edge; shared by every list so the ⋮ is always in the same spot. Always laid out, shown only
// while its row is revealed.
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
  margin-right: -6px;
  visibility: ${({ $revealed }) => ($revealed ? 'visible' : 'hidden')};
  &:hover {
    background: ${BUTTON_HOVER_TINT};
  }
`;
const EmptyHint = styled.div`
  padding: 8px 14px;
  font-family: ${T.fontUi};
  font-size: 12px;
  color: ${T.textTertiary};
`;
