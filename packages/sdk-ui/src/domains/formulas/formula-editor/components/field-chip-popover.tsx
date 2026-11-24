import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { css } from '@emotion/react';
import styled from '@emotion/styled';

import { type Placement, placeOnEdge } from '../core/anchor-position';
import {
  aggregationLabel,
  type AggregationOption,
  aggregationsForColumn,
  ALL_ITEMS,
} from '../core/column-aggregations';
import { canFilterToken, definitionOf, tokenKindOf } from '../core/formula-token';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { boundsOf, usePopupFrame } from '../hooks/use-popup-frame';
import { tokens as T } from '../tokens';
import type { FormulaColumn } from '../types';
import {
  AGG_MENU_TRIGGER_ATTR,
  AGG_MENU_WIDTH,
  AggregationMenu,
  aggregationMenuHeight,
} from './aggregation-menu';
import { scrollArea } from './common-styles';
import { FormulaText } from './formula-text';
import { HOVER_CARD_WIDTH } from './hover-card';
import {
  BinIcon,
  ColumnTypeIcon,
  FxIcon,
  ManageIcon,
  PencilIcon,
  PlusIcon,
  RenameIcon,
  UnlinkIcon,
} from './icons';

/** Inside its border, as wide as a function's card — a shared formula's too. */
const CARD_WIDTH = HOVER_CARD_WIDTH - 2;
const SHARED_CARD_WIDTH = CARD_WIDTH;
/** Only used until the card has rendered and its real height can be measured. */
const CARD_HEIGHT = 190;
const CARD_GAP = 6;
/** Between the Aggregation button and its menu. */
const MENU_GAP = 4;

/**
 * Props for the field-chip hover card.
 */
export interface FieldChipPopoverProps {
  /** The token's name in the formula; the rename field starts from it. */
  name: string;
  /** The token's own entry — it carries the source column AND how this token aggregates it. */
  column: FormulaColumn | undefined;
  /** The chip the card opens below. */
  anchorEl: HTMLElement;
  /** Whether the token carries a filter; the footer then offers editing and removing it. */
  hasFilter: boolean;
  /** The token's filter in words, under its buttons: `Top 10 by Total Cost`. */
  filterText?: string;
  /** Whether embedded field filters are offered (false for calculated dimensions — not yet functional). */
  allowFilter?: boolean;
  /** Whether the token's aggregation can change (false for calculated dimensions, read row by row). */
  allowAggregation?: boolean;
  /** What a shared formula says about itself, when the host knows it. */
  description?: string;
  /** Called with the old and the new name when a changed name is committed (Enter or blur). */
  onRename: (oldName: string, newName: string) => void;
  /** Opens the filter editor, to add a filter or edit the one that is set. */
  onOpenFilterEditor: () => void;
  /** Removes the token's filter. */
  onClearFilter: () => void;
  /** Rebinds the token to a different aggregation. The formula text around it never changes. */
  onChangeAggregation?: (option: AggregationOption) => void;
  /** Replaces this shared-formula token with the definition it stands for. */
  onFlatten?: () => void;
  /**
   * Opens Manage for this shared formula; omitted when it cannot be resolved, or while a shared
   * formula is being edited.
   */
  onManage?: () => void;
  /** Called after Enter commits a rename. */
  onClose: () => void;
  /** Gives the focus back to the formula: the card closed holding it. */
  onReturnFocus?: () => void;
  /** Hover-intent handlers so the card stays open while the pointer is over it. */
  onMouseEnter?: () => void;
  /** Pointer left the card or its aggregation menu; the other half of the hover-intent pair. */
  onMouseLeave?: () => void;
}

/**
 * The card on a token in the formula (design board "Columns in the formula — tokens, aggregation,
 * renaming").
 *
 * A **column** shows the name you can change, the source you cannot, and the aggregation you can
 * change — plus a filter row only when it is on *All items*. A **shared formula** shows something
 * else entirely: its definition and its description, each cut short because this is a hover and not
 * a reading surface, plus a way to bring that definition into your own formula. It has no table, no
 * column and no aggregation, so those rows do not appear at all.
 *
 * @param props - Component props.
 * @returns The card, plus its aggregation menu while that is open.
 */
export function FieldChipPopover(props: FieldChipPopoverProps) {
  const {
    name,
    column,
    anchorEl,
    hasFilter,
    filterText,
    allowFilter = true,
    allowAggregation = true,
    description,
    onRename,
    onOpenFilterEditor,
    onClearFilter,
    onChangeAggregation,
    onFlatten,
    onManage,
    onClose,
    onReturnFocus,
    onMouseEnter,
    onMouseLeave,
  } = props;
  const { t } = useEditorTranslation();
  const [alias, setAlias] = useState(name);
  const [editing, setEditing] = useState(false);
  // A new aggregation renames the token under the open card: its name follows, unless being typed —
  // set as the name changes, during the render, not after it.
  const [aliasOf, setAliasOf] = useState(name);
  if (name !== aliasOf && !editing) {
    setAliasOf(name);
    setAlias(name);
  }
  const [aggMenu, setAggMenu] = useState<{ position: Placement; trigger: HTMLElement } | null>(
    null,
  );
  const [cardHeight, setCardHeight] = useState(CARD_HEIGHT);
  const frame = usePopupFrame();
  const cardRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Escape blurs the field, which would otherwise commit the abandoned text: the blur handler runs
  // before the reverted `alias` has been applied, so it has to be told to stand down.
  const abandonRef = useRef(false);
  // Where the chip was when the card opened: the formula may redraw its chips, and one taken out
  // of the page measures as a 0 × 0 box at the top.
  const [openedAt] = useState(() => anchorEl.getBoundingClientRect());
  // Whether the focus is on the card or its menu. Closing with it there leaves it nowhere — removing
  // the focused element does not blur it — so the formula takes it back; when the card closes for a
  // step, the formula is hidden and does not.
  const holdsFocusRef = useRef(false);
  const onReturnFocusRef = useRef(onReturnFocus);
  useLayoutEffect(() => {
    onReturnFocusRef.current = onReturnFocus;
  });
  useEffect(
    () => () => {
      if (holdsFocusRef.current) onReturnFocusRef.current?.();
    },
    [],
  );

  // Focus selects the whole name, so typing replaces it and you can see what you are replacing.
  useLayoutEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const isShared = tokenKindOf(column) === 'shared';
  const definition = definitionOf(column);
  const canFilter = allowFilter && canFilterToken(column);
  const current = column?.aggregation ?? ALL_ITEMS;

  // Placed against an assumed height first, then against the card's own once it has laid out: a
  // card hung above its chip must end exactly on the gap.
  useLayoutEffect(() => {
    const height = cardRef.current?.offsetHeight;
    if (height) setCardHeight(height);
  }, [
    anchorEl,
    isShared,
    canFilter,
    allowAggregation,
    hasFilter,
    filterText,
    definition,
    description,
  ]);

  const commitRename = () => {
    setEditing(false);
    if (abandonRef.current) {
      abandonRef.current = false;
      setAlias(name);
      return;
    }
    const next = alias.trim();
    if (next && next !== name) onRename(name, next);
    else setAlias(name);
  };

  const width = isShared ? SHARED_CARD_WIDTH : CARD_WIDTH;
  const anchorRect = anchorEl.isConnected ? anchorEl.getBoundingClientRect() : openedAt;
  // The card hangs from its chip inside the editor's frame: 6px under it, its left edge on the
  // chip's — or over the chip when the frame has no room below.
  const { top, left } = placeOnEdge(
    anchorRect,
    { width: width + 2, height: cardHeight },
    frame.getBounds(),
    { gap: CARD_GAP, align: 'start' },
  );

  // The menu hangs from the Aggregation button: 4px under it, right edges on one line.
  const openAggMenu = (button: HTMLElement) => {
    setAggMenu((open) => {
      if (open) return null;
      const groups = aggregationsForColumn(column ?? { type: 'numeric' });
      return {
        position: placeOnEdge(
          button.getBoundingClientRect(),
          { width: AGG_MENU_WIDTH, height: aggregationMenuHeight(groups) },
          frame.getBounds(),
          { gap: MENU_GAP, align: 'end', screen: boundsOf(null) },
        ),
        trigger: button,
      };
    });
  };

  return (
    <CardGroup
      onFocus={() => {
        holdsFocusRef.current = true;
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) holdsFocusRef.current = false;
      }}
    >
      <Card
        ref={cardRef}
        style={{ width, top, left }}
        onMouseDown={(e) => e.stopPropagation()}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        <Header>
          <TitleRow>
            {/* What the token is, as the lists mark it: fx for a shared formula, else the column's
                type. */}
            <TitleMark>
              {isShared ? (
                <FxIcon size={16} color={T.textPrimary} />
              ) : (
                column && <ColumnTypeIcon type={column.type} size={16} color={T.textPrimary} />
              )}
            </TitleMark>
            <NameInput
              ref={inputRef}
              value={alias}
              onChange={(e) => setAlias(e.target.value)}
              onFocus={() => setEditing(true)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                // Enter that confirms an IME candidate is the input method's, not a commit.
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Enter') {
                  // The card closes now and the formula takes the focus back before the key's own
                  // action runs, which would type a line break there.
                  e.preventDefault();
                  commitRename();
                  onClose();
                } else if (e.key === 'Escape') {
                  // Undoes the rename only; the next Escape closes the card.
                  e.preventDefault();
                  abandonRef.current = true;
                  inputRef.current?.blur();
                }
              }}
              $editing={editing}
              aria-label={t('formulaEditor.token.name.label')}
              title={t('formulaEditor.token.name.hint')}
            />
            <RenameButton
              type="button"
              title={t('formulaEditor.token.rename')}
              aria-label={t('formulaEditor.token.rename')}
              onClick={() => inputRef.current?.focus()}
            >
              <RenameIcon size={16} color={T.iconPrimary} />
            </RenameButton>
          </TitleRow>
        </Header>

        {isShared ? (
          <>
            {(definition || description) && (
              // What the formula is for, beside what it is.
              <SharedBody>
                {description && <CardDescription>{description}</CardDescription>}
                {definition && (
                  <Definition>
                    <FormulaText text={definition} />
                  </Definition>
                )}
              </SharedBody>
            )}
            {(onManage || onFlatten) && (
              <SharedFooter>
                {onFlatten && (
                  <FooterButton type="button" $start onClick={onFlatten}>
                    <UnlinkIcon size={16} color={T.textPrimary} />
                    {t('formulaEditor.token.detach')}
                  </FooterButton>
                )}
                {onManage && (
                  <FooterButton type="button" onClick={onManage}>
                    <ManageIcon size={16} color={T.textPrimary} weight={1.6} />
                    {t('formulaEditor.common.manage')}
                  </FooterButton>
                )}
              </SharedFooter>
            )}
          </>
        ) : (
          <>
            <Details>
              <Row>
                <Label>{t('formulaEditor.token.table')}</Label>
                <Value>{column?.table ?? '—'}</Value>
              </Row>
              {column?.originalName && column.originalName !== name && (
                // Renamed, the token's name no longer says which column it reads.
                <Row>
                  <Label>{t('formulaEditor.token.column')}</Label>
                  <Value>{column.originalName}</Value>
                </Row>
              )}

              {column && allowAggregation && (
                <Row>
                  <Label>{t('formulaEditor.token.aggregation.label')}</Label>
                  <QuietTrigger
                    type="button"
                    title={t('formulaEditor.token.aggregation.hint')}
                    {...{ [AGG_MENU_TRIGGER_ATTR]: '' }}
                    onClick={(e) => openAggMenu(e.currentTarget)}
                  >
                    {aggregationLabel(current)}
                  </QuietTrigger>
                </Row>
              )}
            </Details>

            {canFilter && (
              // The filter apart, under what the token reads: none yet, a plus adds one; one set,
              // it is edited or removed here and read under the row.
              <FilterSection>
                <Row>
                  <Label>{t('formulaEditor.token.filter.label')}</Label>
                  {hasFilter ? (
                    <>
                      <IconAction
                        type="button"
                        title={t('formulaEditor.token.filter.edit')}
                        aria-label={t('formulaEditor.token.filter.edit')}
                        onClick={onOpenFilterEditor}
                      >
                        <PencilIcon size={16} color={T.iconPrimary} weight={1.3} />
                      </IconAction>
                      <IconAction
                        type="button"
                        title={t('formulaEditor.token.filter.remove')}
                        aria-label={t('formulaEditor.token.filter.remove')}
                        onClick={onClearFilter}
                      >
                        <BinIcon size={16} color={T.iconPrimary} weight={1.3} />
                      </IconAction>
                    </>
                  ) : (
                    <IconAction
                      type="button"
                      title={t('formulaEditor.token.filter.add')}
                      aria-label={t('formulaEditor.token.filter.add')}
                      onClick={onOpenFilterEditor}
                    >
                      <PlusIcon size={24} color={T.iconPrimary} weight={1.3} />
                    </IconAction>
                  )}
                </Row>
                {hasFilter && filterText && <FilterWords>{filterText}</FilterWords>}
              </FilterSection>
            )}
          </>
        )}
      </Card>

      {aggMenu && column && !isShared && (
        <AggregationMenu
          groups={aggregationsForColumn(column)}
          position={aggMenu.position}
          trigger={aggMenu.trigger}
          current={current}
          onSelect={(option) => {
            onChangeAggregation?.(option);
            setAggMenu(null);
          }}
          onClose={() => setAggMenu(null)}
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
        />
      )}
    </CardGroup>
  );
}

/** The card and its menu, both fixed: one element to tell whether the focus is on either. */
const CardGroup = styled.div`
  display: contents;
`;
const Card = styled.div`
  position: fixed;
  z-index: 1401;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusModal};
  box-shadow: ${T.shadowMd};
  font-family: ${T.fontUi};
  overflow: hidden;
`;
// The name as the card's title, and for a shared formula its description under it — the hover
// cards' head: 16px in, the title's text where every section's starts.
const Header = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 10px 10px 16px;
  border-bottom: 1px solid ${T.borderSubtle};
`;
// The mark, then the name — its text 8px after the mark, as in the other cards' heads, the field's
// own inset taking those 8px.
const TitleRow = styled.div`
  display: flex;
  align-items: center;
`;
const CardDescription = styled.div`
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 13px;
  line-height: 18px;
  color: ${T.textPrimary};
`;
// At rest the name is the title, plain; hovering it reveals the field it is, and the button beside
// it says so before the pointer gets there. Editing it renames the token in the formula.
const TitleMark = styled.span`
  flex: none;
  display: flex;
  &:empty {
    display: none;
  }
`;
const NameInput = styled.input<{ $editing: boolean }>`
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0 7px;
  border: 1px solid transparent;
  border-radius: ${T.radiusS};
  outline: none;
  cursor: text;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  font-weight: 600;
  color: ${T.textPrimary};
  background: transparent;
  ${({ $editing }) =>
    $editing
      ? css`
          border: 1px solid ${T.borderFocus};
          background: ${T.bgPrimary};
        `
      : css`
          &:hover {
            border: 1px solid ${T.borderDefault};
            background: ${T.bgSubtle};
          }
        `}
`;
const RenameButton = styled.button`
  width: 28px;
  height: 28px;
  flex: none;
  border: 0;
  background: transparent;
  border-radius: ${T.radiusS};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  &:hover {
    background: ${T.hover};
  }
`;
// The token's settings, a row each: what it is called on the left, its control on the right.
const Details = styled.div`
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;
const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;
const Label = styled.span`
  flex: 1;
  font-size: 13px;
  line-height: 18px;
  color: ${T.textSecondary};
`;

// --- shared formula ---
const SharedBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
`;
/** The definition in its frame: in full up to ten lines, then it scrolls, so the actions stay in reach. */
const Definition = styled.div`
  box-sizing: border-box;
  max-height: 252px;
  overflow-y: auto;
  ${scrollArea}
  padding: 6px 12px;
  background: ${T.bgSubtle};
  border: 1px solid ${T.borderSubtle};
  border-radius: ${T.radiusS};
  font-family: ${T.fontCode};
  font-size: 13px;
  line-height: 24px;
  color: ${T.textPrimary};
  white-space: pre-wrap;
`;
// Its two actions, alike, at the end.
const SharedFooter = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-top: 1px solid ${T.borderSubtle};
  background: ${T.bgSubtle};
`;

// Detach starts the footer as a text button — no frame, a fill under the pointer; Manage ends it,
// framed. Either alone keeps its side.
const FooterButton = styled.button<{ $start?: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  flex: none;
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  line-height: 1;
  color: ${T.textPrimary};
  cursor: pointer;
  ${({ $start }) =>
    $start
      ? `margin: 0 auto 0 -8px; padding: 0 8px; border: 0; background: transparent;`
      : `margin-left: auto; padding: 0 10px; border: 1px solid ${T.borderDefault}; background: ${T.bgPrimary};`}
  &:hover {
    background: ${T.hover};
  }
`;
const Value = styled.span`
  font-size: 13px;
  line-height: 18px;
  color: ${T.textPrimary};
`;
// The aggregation as the Columns list shows it under the pointer: quiet, a dashed line under it
// saying it can be changed; under the pointer it takes the ink.
const QuietTrigger = styled.button`
  min-width: 0;
  padding: 0 0 1px;
  border: 0;
  border-bottom: 1px dashed ${T.borderStrong};
  background: transparent;
  white-space: nowrap;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  line-height: 18px;
  color: ${T.textSecondary};
  cursor: pointer;
  &:hover {
    color: ${T.textPrimary};
  }
  &:focus-visible {
    outline: none;
    box-shadow: ${T.focusRing};
    border-radius: 2px;
  }
`;
// The token's filter, a section of its own under what the token reads.
const FilterSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 16px 12px;
  border-top: 1px solid ${T.borderSubtle};
`;
// The filter in words, under its row, in full.
const FilterWords = styled.div`
  margin-top: -2px;
  font-size: 13px;
  line-height: 18px;
  color: ${T.textPrimary};
  overflow-wrap: anywhere;
`;
// A small square action at a row's end: add, edit or remove the filter.
const IconAction = styled.button`
  width: 28px;
  height: 28px;
  flex: none;
  margin: -2px -7px -2px 0;
  border: 0;
  background: transparent;
  border-radius: ${T.radiusS};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  &:hover {
    background: ${T.hover};
  }
`;
