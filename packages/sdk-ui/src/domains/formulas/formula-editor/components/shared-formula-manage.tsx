import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import styled from '@emotion/styled';
import { attributeFactory, type DataSource } from '@sisense/sdk-data';

import type { FormulaUsage } from '../core/formula-usage';
import { sharedFormulaOutputType } from '../core/shared-formula-reference';
import { CodeEditor } from '../engine/code-editor';
import { useAiContextEnabled } from '../hooks/use-ai-context-enabled';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { useHeldLoading } from '../hooks/use-held-loading';
import { tokens as T } from '../tokens';
import type { FormulaColumn, FunctionEntry, SharedFormula } from '../types';
import { scrollArea } from './common-styles';
import { SaveError } from './flow-footer';
import { CopyIcon, EditIcon, TrashIcon } from './icons';
import { ResultsPreview } from './results-preview';
import { SharedFormulaUsageList } from './shared-formula-popovers';
import { formatModified } from './shared-formula-tooltip';
import {
  COMPACT_SIDE_PANEL_WIDTH,
  SIDE_PANEL_WIDTH,
  StepActionButton,
  StepFooter,
  ViewRoot,
} from './step-styles';

/** Props for {@link ClampedValue}. */
interface ClampedValueProps {
  /** The field's text; a new one is measured again. */
  text: string;
  /** Whether the dialog is small. */
  compact?: boolean;
}

/**
 * A field's text cut to three lines, with a Show more only when three lines really cut it. Measured
 * cut, so not while it is open — again once it closes; `compact` changes the panel's width, and so
 * how many lines the text takes.
 *
 * @param props - Component props.
 * @returns The text and, when it is cut, its Show more / Show less.
 */
function ClampedValue(props: ClampedValueProps) {
  const { text, compact } = props;
  const { t } = useEditorTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    const element = ref.current;
    if (open || !element) return undefined;
    const measure = () => setCut(element.scrollHeight > element.clientHeight + 1);
    measure();
    // The panel's width can change with the text unchanged (the rail it takes is measured late).
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, compact, open]);

  return (
    <>
      <ClampedText ref={ref} $open={open}>
        {text}
      </ClampedText>
      {(cut || open) && (
        <MoreButton type="button" onClick={() => setOpen((current) => !current)}>
          {open ? t('formulaEditor.common.showLess') : t('formulaEditor.common.showMore')}
        </MoreButton>
      )}
    </>
  );
}

/**
 * Props for {@link SharedFormulaManage}.
 */
export interface SharedFormulaManageProps {
  /** The shared formula to manage, as the list has it now. */
  formula: SharedFormula;
  /** The formula as Edit shared formula opens it, its token filters on their chips. */
  expression: string;
  /** The editor's functions, for the formula's colours and hover cards. */
  catalog: FunctionEntry[];
  /** The columns its tokens stand for, so they read as the editor's chips. */
  columns: FormulaColumn[];
  /** The tokens that carry a filter. */
  columnsWithFilters?: string[];
  /** Data source the results preview runs against. */
  dataSource: DataSource | undefined;
  /** What references the formula, for Used in. */
  usage: FormulaUsage;
  /** Whether the references are still loading. */
  usageLoading: boolean;
  /** Builds a dashboard URL, so every reference can be opened in a new tab. */
  dashboardHref?: (oid: string) => string;
  /** Whether the dialog is small: the panel then takes the rail's share of the width. */
  compact?: boolean;
  /** The rail's width in the small dialog, so this panel is as wide as the rail was. */
  railWidth?: number;
  /** Opens Edit shared formula; without it the formula has no pencil. */
  onEditFormula?: () => void;
  /** Opens Edit details; without it Details has no pencil. */
  onEditDetails?: () => void;
  /**
   * Opens Edit, the wizard — the formula, then its details, then one Save — from the footer; without
   * it the footer has no Edit.
   */
  onEdit?: () => void;
  /** Duplicates the formula under a new name; without it the footer has no Duplicate. */
  onDuplicate?: () => void;
  /**
   * Whether a duplicate is being made, so its button reads "Duplicating…" and waits. Delete formula
   * waits with it: the copy's save closes Manage, which would leave Delete's question open over
   * nothing.
   */
  duplicateBusy?: boolean;
  /** Opens Delete; without it there is no Delete. */
  onDelete?: () => void;
  /** Whether Delete is open, so its button keeps looking pressed. */
  deleteOpen?: boolean;
  /** Why the last action from Manage failed — a Duplicate — shown above its footer. */
  error?: string | null;
}

/**
 * Manage — one shared formula in the editor's frame, in place of its body. Left, the formula in the
 * editor itself, read only, with a pencil for Edit shared formula, over its live results preview. Right,
 * where the rail was: Details (name, description, AI context) with a pencil for Edit details, when
 * it last changed and who owns it, and everywhere it is used. The footer holds Delete formula,
 * Duplicate and Edit, each when its handler is given; with none, there is no footer.
 *
 * @param props - Component props.
 * @returns The view and its footer, for the editor's body.
 */
export function SharedFormulaManage(props: SharedFormulaManageProps) {
  const {
    formula,
    expression,
    catalog,
    columns,
    columnsWithFilters,
    dataSource,
    usage,
    usageLoading,
    dashboardHref,
    compact,
    railWidth,
    onEditFormula,
    onEditDetails,
    onEdit,
    onDuplicate,
    duplicateBusy = false,
    onDelete,
    deleteOpen = false,
    error,
  } = props;
  const { t, i18n } = useEditorTranslation();
  const aiContextEnabled = useAiContextEnabled();
  const viewRef = useRef<HTMLDivElement>(null);

  // The keyboard starts in the view, where Tab reaches its pencils.
  useEffect(() => {
    viewRef.current?.focus();
  }, []);

  const modified = formatModified(formula.lastUpdated, i18n.language);
  // The loader holds for a beat, so a quick answer does not flash it.
  const usageShownLoading = useHeldLoading(usageLoading);
  const counted = !usageShownLoading && !usage.unknown && usage.total > 0;
  // A calculated dimension's preview lists its values, as the editor's own preview does.
  const valuesAttribute = useMemo(() => {
    if (sharedFormulaOutputType(formula) !== 'calculatedDimension') return undefined;
    const { measure } = formula;
    return measure
      ? attributeFactory.customFormula(formula.name, measure.expression, measure.context)
      : null;
  }, [formula]);

  return (
    <ViewRoot data-testid="csdk-formula-editor-manage-view">
      <View
        ref={viewRef}
        tabIndex={-1}
        role="region"
        aria-label={t('formulaEditor.sharedFormulas.manage.label', {
          name: formula.name,
          interpolation: { escapeValue: false },
        })}
      >
        <WorkColumn>
          <FormulaZone>
            <ZoneHeader>
              <Overline>{t('formulaEditor.sharedFormulas.fields.formula')}</Overline>
              {onEditFormula && (
                <EditButton
                  type="button"
                  title={t('formulaEditor.sharedFormulas.manage.editFormula')}
                  aria-label={t('formulaEditor.sharedFormulas.manage.editFormula')}
                  onClick={onEditFormula}
                >
                  <EditIcon color={T.iconPrimary} />
                </EditButton>
              )}
            </ZoneHeader>
            <EditorHost>
              <CodeEditor
                value={expression}
                onChange={ignoreChange}
                editable={false}
                catalog={catalog}
                columns={columns}
                columnsWithFilters={columnsWithFilters}
              />
            </EditorHost>
          </FormulaZone>
          <ResultsPreview
            dataSource={dataSource}
            measure={formula.measure ?? null}
            attribute={valuesAttribute}
            hasErrors={false}
            isEmpty={!formula.measure}
          />
        </WorkColumn>

        <Panel $compact={compact} $railWidth={railWidth}>
          <DetailCard>
            <ZoneHeader>
              <Overline>{t('formulaEditor.sharedFormulas.manage.details')}</Overline>
              {onEditDetails && (
                <EditButton
                  type="button"
                  title={t('formulaEditor.sharedFormulas.manage.editDetails')}
                  aria-label={t('formulaEditor.sharedFormulas.manage.editDetails')}
                  onClick={onEditDetails}
                >
                  <EditIcon color={T.iconPrimary} />
                </EditButton>
              )}
            </ZoneHeader>
            <Fields $compact={compact}>
              {/* The name heads the details, then when it was last changed, then its
                  description: no labels needed. The name stops at two lines, so the modified line
                  sits in one place whichever formula is open; the description and AI context stop
                  at three. */}
              <ClampField>
                {/* Two lines at most; the title bar and the tooltip have it whole. */}
                <NameValue title={formula.name}>{formula.name}</NameValue>
                <ModifiedLine>{modified ?? '—'}</ModifiedLine>
                {formula.description ? (
                  <ClampedValue text={formula.description} compact={compact} />
                ) : (
                  <NotSet>{t('formulaEditor.common.noDescription')}</NotSet>
                )}
              </ClampField>
              {aiContextEnabled && (
                <ClampField>
                  <FieldLabel>{t('formulaEditor.sharedFormulas.fields.aiContext')}</FieldLabel>
                  {formula.aiContext ? (
                    <ClampedValue text={formula.aiContext} compact={compact} />
                  ) : (
                    <NotSet>{t('formulaEditor.common.notSet')}</NotSet>
                  )}
                </ClampField>
              )}
            </Fields>
          </DetailCard>

          <DetailCard $fill>
            <ZoneHeader>
              {/* The count is part of the title, not a badge beside it. */}
              <Overline>
                {counted
                  ? t('formulaEditor.sharedFormulas.usedIn.titleWithTotal', { total: usage.total })
                  : t('formulaEditor.sharedFormulas.usedIn.title')}
              </Overline>
            </ZoneHeader>
            <UsedInList>
              <SharedFormulaUsageList
                usage={usage}
                isLoading={usageShownLoading}
                dashboardHref={dashboardHref}
              />
            </UsedInList>
          </DetailCard>
        </Panel>
      </View>

      {error && <SaveError message={error} />}
      {/* With nothing to hold — no Delete or Edit for whoever may only look — there is no footer at all. */}
      {(onDelete || onDuplicate || onEdit) && (
        <StepFooter>
          {onDelete && (
            <FooterButton
              type="button"
              $danger
              $pressed={deleteOpen}
              aria-expanded={deleteOpen}
              disabled={duplicateBusy}
              onClick={onDelete}
              data-testid="csdk-formula-editor-delete-button"
            >
              <TrashIcon size={16} color={T.negative} />
              {t('formulaEditor.sharedFormulas.manage.deleteFormula')}
            </FooterButton>
          )}
          <FooterSpacer />
          {onDuplicate && (
            <FooterButton
              type="button"
              $pressed={duplicateBusy}
              disabled={duplicateBusy}
              onClick={onDuplicate}
              data-testid="csdk-formula-editor-duplicate-button"
            >
              <CopyIcon size={16} color={T.iconPrimary} />
              {duplicateBusy
                ? t('formulaEditor.sharedFormulas.manage.duplicating')
                : t('formulaEditor.common.duplicate')}
            </FooterButton>
          )}
          {onEdit && (
            <StepActionButton
              type="button"
              onClick={onEdit}
              data-testid="csdk-formula-editor-edit-button"
            >
              {t('formulaEditor.common.edit')}
            </StepActionButton>
          )}
        </StepFooter>
      )}
    </ViewRoot>
  );
}

SharedFormulaManage.displayName = 'SharedFormulaManage';

// The formula is read only here, so the editor's changes have nowhere to go.
const ignoreChange = () => undefined;

const View = styled.div`
  flex: 1;
  display: flex;
  min-height: 0;
  min-width: 0;
  outline: none;
`;
const WorkColumn = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  /* 6px: what the editor's 8px gap leaves between these two cards once its splitter strip is
     counted (two gaps less the strip's 10px), so going to Edit shared formula moves nothing. */
  gap: 6px;
  padding: 6px;
  background: ${T.bgSecondary};
  min-width: 0;
  min-height: 0;
  overflow: hidden;
`;
const FormulaZone = styled.div`
  flex: 1.5;
  display: flex;
  flex-direction: column;
  min-height: 150px;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusM};
  overflow: hidden;
`;
const ZoneHeader = styled.div`
  flex: none;
  height: 36px;
  display: flex;
  align-items: center;
  gap: 8px;
  /* The 24px buttons sit 6px from the top, the bottom and the card's side, so the glyph inside
     (4px in) is as far from the card's top as from its side. */
  padding: 0 6px 0 16px;
  border-bottom: 1px solid ${T.borderSubtle};
`;
const Overline = styled.span`
  flex: 1;
  /* A panel's title in the regular body text style, secondary so the content under it leads. */
  font-family: ${T.fontUi};
  font-size: 13px;
  font-weight: 400;
  color: ${T.textSecondary};
`;
/** A pencil in a frame — the one action of a read-only zone. */
// As in the formula card: the editor fills it and scrolls itself.
const EditorHost = styled.div`
  flex: 1;
  min-height: 0;
  overflow: hidden;
`;
// Where the rail was, as wide as the rail; it scrolls as one. Flat sections on white, set apart by
// a rule between them.
const Panel = styled.div<{ $compact?: boolean; $railWidth?: number }>`
  flex: none;
  box-sizing: border-box;
  width: ${({ $compact, $railWidth }) =>
    $compact ? ($railWidth ? `${$railWidth}px` : COMPACT_SIDE_PANEL_WIDTH) : SIDE_PANEL_WIDTH};
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  background: ${T.bgPrimary};
  border-left: 1px solid ${T.borderDefault};
  ${scrollArea}
`;
const DetailCard = styled.div<{ $fill?: boolean }>`
  /* The last section takes the panel's spare height, so its rule and the panel end together. */
  flex: ${({ $fill }) => ($fill ? '1 0 auto' : 'none')};
  position: relative;
  display: flex;
  flex-direction: column;
  /* A rule between sections: on the one that follows (a selector on the component itself would miss
     the filling one, whose class differs), inset to the content's 16px sides, not edge to edge. */
  & + *::before {
    content: '';
    position: absolute;
    top: 0;
    left: 16px;
    right: 16px;
    height: 1px;
    background: ${T.borderDefault};
  }
  /* A section's title row: no rule under it. Every section's reads as Details does — its title sits
     where the formula card's does, so the titles and their pencils share a line and the room above
     each is the same: the card's title row centres on 25px (6px of padding, its 1px border, half its
     36px), and so does this one — 13px, then a 24px row. Nothing below it, so the content follows
     close under it. */
  & > :first-child {
    box-sizing: border-box;
    height: 37px;
    /* 13px on the right puts the pencil's glyph (4px inside its button) 17px from the panel's side,
       as far as it is from the top — the same even inset as the formula card's pencil. */
    padding: 13px 13px 0 16px;
    border-bottom: none;
  }
`;
/**
 * Details' least height in the large dialog: room for a one-line name with its date, a three-line
 * description and a line of AI context, so Used in starts in about one place for most formulas. The
 * small dialog has no height to spare, so its Details is only as tall as its content.
 */
const LARGE_FIELDS_MIN_HEIGHT = 160;
// Groups (the name with its date and description, then AI context) sit further apart than the
// lines inside them, so they read as groups.
const Fields = styled.div<{ $compact?: boolean }>`
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 8px 16px 14px;
  min-height: ${({ $compact }) => ($compact ? 'auto' : `${LARGE_FIELDS_MIN_HEIGHT}px`)};
`;
// An icon button for a zone's header: the design system's pencil, no fill or border, a tint only
// under the pointer.
const EditButton = styled.button`
  width: 24px;
  height: 24px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: ${T.radiusS};
  background: transparent;
  cursor: pointer;
  &:hover {
    background: ${T.hover};
  }
  &:focus-visible {
    outline: none;
    box-shadow: ${T.focusRing};
  }
`;
// The panel reads in one text style: 13px, regular; the labels and secondary lines are grey.
// A field's label reads as a label, not as text: small and secondary, above its value.
const FieldLabel = styled.div`
  font-family: ${T.fontUi};
  font-weight: 400;
  font-size: 11px;
  line-height: 16px;
  color: ${T.textSecondary};
`;
const FieldValue = styled.div`
  margin-top: 2px;
  font-family: ${T.fontUi};
  font-size: 13px;
  font-weight: 400;
  line-height: 18px;
  color: ${T.textPrimary};
  overflow-wrap: anywhere;
`;
// Two lines at most, then an ellipsis.
const NameValue = styled.div`
  font-family: ${T.fontDisplay};
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;
  color: ${T.textPrimary};
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;
const NotSet = styled(FieldValue)`
  color: ${T.textSecondary};
`;
// A field whose text may be cut: its Show more sits under it, on its own line.
const ClampField = styled.div`
  display: flex;
  flex-direction: column;
`;
// Three lines until Show more opens it.
const ClampedText = styled(FieldValue)<{ $open: boolean }>`
  ${({ $open }) =>
    !$open &&
    `
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  `}
`;
const MoreButton = styled.button`
  align-self: flex-start;
  margin-top: 2px;
  padding: 0;
  border: none;
  background: transparent;
  font-family: ${T.fontUi};
  font-size: 13px;
  line-height: 16px;
  color: ${T.textLink};
  cursor: pointer;
`;
// A little room between Used in and its first row.
const UsedInList = styled.div`
  padding-top: 8px;
`;
// Under the name, quieter than the description that follows it.
const ModifiedLine = styled.div`
  margin: 2px 0 10px;
  font-family: ${T.fontUi};
  font-size: 11px;
  line-height: 16px;
  color: ${T.textSecondary};
`;
// The footer's actions, borderless like the editor's Save as shared.
const FooterSpacer = styled.div`
  flex: 1;
`;
const FooterButton = styled.button<{ $pressed: boolean; $danger?: boolean }>`
  /* The first one is pulled left by its own padding, so its icon lines up with the title. */
  &:first-child {
    margin-left: -10px;
  }
  display: flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 16px;
  border: none;
  background: ${({ $pressed }) => ($pressed ? T.bgPressed : 'transparent')};
  border-radius: ${T.radiusS};
  font-family: ${T.fontUi};
  font-size: 13px;
  /* Delete reads in the system's negative colour, as an error does. */
  color: ${({ $danger }) => ($danger ? T.negative : T.textPrimary)};
  cursor: pointer;
  &:hover {
    background: ${T.hover};
  }
`;
