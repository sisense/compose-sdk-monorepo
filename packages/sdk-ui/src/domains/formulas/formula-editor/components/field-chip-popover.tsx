/* eslint-disable i18next/no-literal-string -- design impl: user-facing strings pending i18n wiring */
import { useLayoutEffect, useRef, useState } from 'react';

import { css } from '@emotion/react';
import styled from '@emotion/styled';

import { placeRowMenu } from '../core/anchor-position';
import {
  aggregationLabel,
  type AggregationOption,
  aggregationsForColumn,
  ALL_ITEMS,
} from '../core/column-aggregations';
import { canFilterToken, definitionOf, tokenKindOf } from '../core/formula-token';
import { tokens as T } from '../tokens';
import type { FormulaColumn } from '../types';
import {
  AGG_MENU_TRIGGER_ATTR,
  AGG_MENU_WIDTH,
  AggregationMenu,
  aggregationMenuHeight,
} from './aggregation-menu';
import { FormulaText } from './formula-text';
import { ChevronDownIcon, CloseIcon, FilterIcon, FlattenIcon, PencilIcon } from './icons';

const CARD_WIDTH = 324;
const SHARED_CARD_WIDTH = 340;
const CARD_HEIGHT = 190;
const CARD_GAP = 6;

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
  /** Whether embedded field filters are offered (false for calculated dimensions — not yet functional). */
  allowFilter?: boolean;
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
  /** Opens the "where used" view for this shared formula; omitted when it cannot be resolved. */
  onShowUsage?: () => void;
  /** Called after Enter commits a rename. */
  onClose: () => void;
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
    allowFilter = true,
    description,
    onRename,
    onOpenFilterEditor,
    onClearFilter,
    onChangeAggregation,
    onFlatten,
    onShowUsage,
    onClose,
    onMouseEnter,
    onMouseLeave,
  } = props;
  const [alias, setAlias] = useState(name);
  const [editing, setEditing] = useState(false);
  const [aggMenu, setAggMenu] = useState<{ top: number; left: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Escape blurs the field, which would otherwise commit the abandoned text: the blur handler runs
  // before the reverted `alias` has been applied, so it has to be told to stand down.
  const abandonRef = useRef(false);

  // Focus selects the whole name, so typing replaces it and you can see what you are replacing.
  useLayoutEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const isShared = tokenKindOf(column) === 'shared';
  const definition = definitionOf(column);
  const canFilter = allowFilter && canFilterToken(column);
  const current = column?.aggregation ?? ALL_ITEMS;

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
  const rect = anchorEl.getBoundingClientRect();
  const top = Math.min(rect.bottom + CARD_GAP, window.innerHeight - CARD_HEIGHT);
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

  const openAggMenu = (button: HTMLElement) => {
    setAggMenu((open) => {
      if (open) return null;
      const groups = aggregationsForColumn(column ?? { type: 'numeric' });
      return placeRowMenu(
        button.getBoundingClientRect(),
        { width: AGG_MENU_WIDTH, height: aggregationMenuHeight(groups) },
        { width: window.innerWidth, height: window.innerHeight },
      );
    });
  };

  return (
    <>
      <Card
        style={{ width, top, left }}
        onMouseDown={(e) => e.stopPropagation()}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        <Header>
          {isShared && <SharedMark>fx</SharedMark>}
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
                commitRename();
                onClose();
              } else if (e.key === 'Escape') {
                // Undoes the rename only; the next Escape closes the card.
                e.preventDefault();
                abandonRef.current = true;
                inputRef.current?.blur();
              }
            }}
            $shared={isShared}
            $editing={editing}
            aria-label="Rename this token"
            title="The name this token reads by. What it points at never changes."
          />
          <PencilButton
            type="button"
            title="Rename"
            aria-label="Rename"
            onClick={() => inputRef.current?.focus()}
          >
            <PencilIcon size={14} color={T.iconPrimary} />
          </PencilButton>
        </Header>

        {isShared ? (
          <>
            <SharedBody>
              {definition && (
                <div>
                  <SectionLabel>Formula</SectionLabel>
                  <Definition>
                    <FormulaText text={definition} />
                    <DefinitionFade />
                  </Definition>
                </div>
              )}
              {description && (
                <div>
                  <SectionLabel>Description</SectionLabel>
                  <Description>
                    {description}
                    <DescriptionFade />
                  </Description>
                </div>
              )}
            </SharedBody>
            <SharedFooter>
              {onShowUsage && (
                <LinkButton type="button" onClick={onShowUsage}>
                  Where used
                </LinkButton>
              )}
              <Spacer />
              {onFlatten && (
                <FooterButton type="button" onClick={onFlatten}>
                  <FlattenIcon size={13} color={T.iconPrimary} />
                  Use flattened form
                </FooterButton>
              )}
            </SharedFooter>
          </>
        ) : (
          <>
            <Details>
              <Row>
                <Label>Table</Label>
                <Value>{column?.table ?? '—'}</Value>
              </Row>
              <Row>
                <Label>Column</Label>
                <Value>{column?.originalName ?? name}</Value>
              </Row>
              {column && (
                <Row>
                  <Label>Aggregation</Label>
                  <AggButton
                    type="button"
                    title="How this token reads the column. Changing it does not change the formula."
                    {...{ [AGG_MENU_TRIGGER_ATTR]: '' }}
                    onClick={(e) => openAggMenu(e.currentTarget)}
                  >
                    {aggregationLabel(current)}
                    <ChevronDownIcon size={13} color={T.textSecondary} />
                  </AggButton>
                </Row>
              )}
            </Details>

            {canFilter && (
              <FilterFooter>
                <FooterLabel>Filter</FooterLabel>
                <FooterButton type="button" onClick={onOpenFilterEditor}>
                  <FilterIcon color={T.iconPrimary} />
                  {hasFilter ? 'Edit filter' : 'Add filter'}
                </FooterButton>
                {hasFilter && (
                  <RemoveFilterButton
                    type="button"
                    title="Remove filter"
                    aria-label="Remove filter"
                    onClick={onClearFilter}
                  >
                    <CloseIcon size={14} color={T.iconPrimary} />
                  </RemoveFilterButton>
                )}
              </FilterFooter>
            )}
          </>
        )}
      </Card>

      {aggMenu && column && !isShared && (
        <AggregationMenu
          groups={aggregationsForColumn(column)}
          position={aggMenu}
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
    </>
  );
}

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
const Header = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 8px 8px 11px;
  border-bottom: 1px solid ${T.borderSubtle};
`;
const SharedMark = styled.span`
  flex: none;
  font-family: ${T.fontCode};
  font-weight: 700;
  font-style: italic;
  font-size: 11px;
  color: ${T.brand800};
`;
// At rest the name is just text; hovering the field itself reveals the input, so the one editable
// line announces itself without a border competing for attention. The pencil is always there — it
// is what says the line can be edited before the pointer ever reaches it.
const NameInput = styled.input<{ $shared: boolean; $editing: boolean }>`
  flex: 1;
  min-width: 0;
  height: 26px;
  padding: 0 7px;
  border: 1px solid transparent;
  border-radius: ${T.radiusS};
  outline: none;
  cursor: text;
  font-family: ${T.fontCode};
  font-size: 13px;
  color: ${({ $shared }) => ($shared ? T.brand800 : T.syntaxField)};
  background: transparent;
  ${({ $editing }) =>
    $editing
      ? css`
          border: 1px solid ${T.brand500};
          box-shadow: ${T.shadowFocus};
          background: ${T.bgPrimary};
        `
      : css`
          &:hover {
            border: 1px solid ${T.borderDefault};
            background: ${T.bgSubtle};
          }
        `}
`;
const PencilButton = styled.button`
  width: 26px;
  height: 26px;
  flex: none;
  border: 0;
  background: transparent;
  border-radius: ${T.radiusS};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
`;
const Details = styled.div`
  padding: 9px 11px;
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
  font-size: 12px;
  line-height: 18px;
  color: ${T.textSecondary};
`;
const Value = styled.span`
  font-size: 12.5px;
  line-height: 18px;
  color: ${T.textPrimary};
`;
const AggButton = styled.button`
  display: flex;
  align-items: center;
  gap: 7px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid ${T.borderDefault};
  background: ${T.bgPrimary};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 12.5px;
  line-height: 1;
  color: ${T.textPrimary};
  cursor: pointer;
`;

// --- shared formula ---
const SharedBody = styled.div`
  padding: 9px 11px;
  display: flex;
  flex-direction: column;
  gap: 9px;
`;
const SectionLabel = styled.div`
  font-family: ${T.fontDisplay};
  font-size: 10.5px;
  line-height: 15px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${T.textTertiary};
`;
/** Three lines of the definition, then a fade — a hover is not a reading surface. */
const Definition = styled.div`
  margin-top: 4px;
  position: relative;
  box-sizing: border-box;
  max-height: 71px;
  overflow: hidden;
  padding: 7px 9px;
  background: ${T.bgSubtle};
  border: 1px solid ${T.borderSubtle};
  border-radius: ${T.radiusS};
  font-family: ${T.fontCode};
  font-size: 11.5px;
  line-height: 19px;
  color: ${T.textPrimary};
  white-space: pre-wrap;
`;
const DefinitionFade = styled.div`
  position: absolute;
  left: 1px;
  right: 1px;
  bottom: 0;
  height: 20px;
  background: linear-gradient(rgba(249, 249, 251, 0), ${T.bgSubtle});
`;
const Description = styled.div`
  margin-top: 4px;
  position: relative;
  max-height: 51px;
  overflow: hidden;
  font-size: 11.5px;
  line-height: 17px;
  color: ${T.textPrimary};
`;
const DescriptionFade = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 17px;
  background: linear-gradient(rgba(255, 255, 255, 0), ${T.bgPrimary});
`;
const SharedFooter = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 11px;
  border-top: 1px solid ${T.borderSubtle};
  background: ${T.bgSubtle};
`;
const LinkButton = styled.button`
  border: 0;
  background: transparent;
  padding: 0;
  font-family: ${T.fontUi};
  font-size: 12px;
  color: ${T.textLink};
  cursor: pointer;
`;
const Spacer = styled.div`
  flex: 1;
`;

// --- filter footer ---
const FilterFooter = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 9px 8px 9px 11px;
  border-top: 1px solid ${T.borderSubtle};
  background: ${T.bgSubtle};
`;
const FooterLabel = styled.span`
  flex: 1;
  font-family: ${T.fontDisplay};
  font-size: 11px;
  line-height: 16px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${T.textSecondary};
`;
const FooterButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  flex: none;
  padding: 0 10px;
  border: 1px solid ${T.borderDefault};
  background: ${T.bgPrimary};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 12.5px;
  line-height: 1;
  color: ${T.textPrimary};
  cursor: pointer;
`;
const RemoveFilterButton = styled.button`
  width: 28px;
  height: 28px;
  flex: none;
  border: 1px solid ${T.borderDefault};
  background: ${T.bgPrimary};
  border-radius: ${T.radiusS};
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover {
    background: ${T.negativeBg};
  }
`;
