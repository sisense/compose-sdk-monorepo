import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import styled from '@emotion/styled';
import {
  AggregationTypes,
  type CalculatedMeasure,
  type DataSource,
  isDimensionalCalculatedMeasure,
  type Measure,
} from '@sisense/sdk-data';

import { AddMeasureDataBrowser } from '@/domains/data-browser/add-measure-popover/add-measure-data-browser';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import type { MenuOptions } from '@/infra/contexts/menu-provider/types';
import { ITEM_ROW_TEST_ID } from '@/shared/components/grouped-items-browser/item-row';
import type { MenuItemSection, MenuPosition } from '@/types';

import { type Placement, placeOnEdge } from '../core/anchor-position';
import type { AggregationGroup, AggregationOption } from '../core/column-aggregations';
import { useEditorTranslation } from '../hooks/use-editor-translation';
import { boundsOf, usePopupFrame } from '../hooks/use-popup-frame';
import { tokens as T } from '../tokens';
import { AGG_MENU_WIDTH, AggregationMenu, aggregationMenuHeight } from './aggregation-menu';
import { FormulaMark } from './formula-mark';
import { FormulaText } from './formula-text';
import { PencilIcon } from './icons';
import {
  PencilButton,
  STEP_COLUMN_SIDE,
  STEP_COLUMN_WIDTH,
  StepBackButton,
  StepBand,
  StepBody,
  StepFooter,
  StepNote,
} from './step-styles';

/** The data browser's own side padding (`DimensionsBrowserContainer`), inside the steps' column. */
const BROWSER_SIDE = 24;

/**
 * The aggregations the data browser's More… offers, each item naming its own in its key, marked as
 * the editor's own menus mark them.
 */
const GLYPHS: Readonly<Record<string, string>> = {
  [AggregationTypes.Sum]: 'Σ',
  [AggregationTypes.CountDistinct]: '|#|',
  [AggregationTypes.Count]: '#',
  [AggregationTypes.Min]: '↓',
  [AggregationTypes.Max]: '↑',
  [AggregationTypes.Average]: '⌀',
  [AggregationTypes.Median]: '~',
  [AggregationTypes.Variance]: 'σ²',
  [AggregationTypes.StandardDeviation]: 'σ',
};

/** The data browser's row, around the More… a menu was opened from. */
const ROW_SELECTOR = `[data-testid="${ITEM_ROW_TEST_ID}"]`;

/**
 * The row a More… sits on, found from the point the data browser opens its menu at.
 *
 * @param container - The step's body.
 * @param position - The data browser's menu position: More…'s right edge and top.
 * @returns The row's rectangle, with More…'s right edge as its own; or a More…-sized box at the
 *   point when no row is there.
 */
function moreAnchor(container: HTMLElement | null, position: MenuPosition): DOMRect {
  const rows = Array.from(container?.querySelectorAll<HTMLElement>(ROW_SELECTOR) ?? []);
  const row = rows
    .map((content) => (content.parentElement ?? content).getBoundingClientRect())
    .find((rect) => rect.top <= position.top + 1 && position.top + 1 <= rect.bottom);
  return row
    ? new DOMRect(position.left - 1, row.top, 1, row.height)
    : new DOMRect(position.left - 1, position.top, 1, 24);
}

type MenuEntry = NonNullable<MenuItemSection['items']>[number];

/** The data browser's More… menu, as the editor draws it: inside its frame, below its row. */
interface MoreMenu {
  groups: AggregationGroup[];
  /**
   * The data browser's entry behind each row the menu draws. By the row itself, not its caption:
   * captions repeat — a date level's Count all and Count unique both read `# of Years`.
   */
  entries: Map<AggregationOption, MenuEntry>;
  position: Placement;
  trigger: HTMLElement | null;
  onClose?: () => void;
}

/** Props of {@link RankedByStep}. */
interface RankedByStepProps {
  /** The token whose filter ranks, as it reads in the formula. */
  name: string;
  /** The data sources the filter editor offers; the browser opens on the first. */
  dataSources: DataSource[];
  /** What the ranking ranks by now: marked in the list. */
  current: Measure | null;
  /** Called with the field picked — under its default aggregation, or one from More…. */
  onPick: (measure: Measure) => void;
  /** Opens the formula editor one level up, for a formula to rank by. */
  onCreateFormula: () => void;
  /**
   * Opens the formula the ranking ranks by now one level up, to edit it. With it, that formula
   * shows in a band over the fields, which the browser has no row for.
   */
  onEditFormula?: (formula: CalculatedMeasure) => void;
  /** Called on Back. */
  onBack: () => void;
  /** While the formula is open over it: hidden, and kept as it is. */
  hidden?: boolean;
}

/**
 * Ranked by as a level of the editor's frame: CSDK's data browser — data source, `fx`, search, the
 * fields and their aggregations — in place of the Add Measure popover. A field picks under its
 * default aggregation, More… lists the others on the editor's popup layer, `fx` opens the editor for
 * a formula; the pick goes down to the filter, as Back does without one. A formula the ranking ranks
 * by already shows in a band over the fields, as a token filter has its Source: at most two lines,
 * the second fading out when there is more, and Manage's pencil to edit it. A field picked
 * replaces it.
 *
 * @param props - The token, the data sources, the current pick and the step's handlers.
 * @returns The step's body and footer, for the editor's frame.
 */
export function RankedByStep(props: RankedByStepProps) {
  const {
    name,
    dataSources,
    current,
    onPick,
    onCreateFormula,
    onEditFormula,
    onBack,
    hidden = false,
  } = props;
  const { t } = useEditorTranslation();
  const formula = current && isDimensionalCalculatedMeasure(current) ? current : null;
  // A formula past two lines is cut there, its second line fading out — measured again as the band's
  // width changes with the editor's size.
  const formulaRef = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    const text = formulaRef.current;
    if (!text) return undefined;
    const measure = () => setCut(text.scrollHeight > text.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(text);
    return () => observer.disconnect();
  }, [formula]);
  const [more, setMore] = useState<MoreMenu | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const frame = usePopupFrame();

  // The keyboard comes into the step whenever it shows: when it opens, and when the formula opened
  // over it closes.
  useEffect(() => {
    if (!hidden) bodyRef.current?.focus();
  }, [hidden]);

  // The data browser opens More… through the menu provider; the editor draws it in its frame.
  const drawMore = useCallback(
    (options: MenuOptions) => {
      const entries = new Map<AggregationOption, MenuEntry>();
      const groups: AggregationGroup[] = options.itemSections.map((section, index) => ({
        divider: index > 0,
        options: (section.items ?? []).map<AggregationOption>((item) => {
          const option: AggregationOption = {
            name: item.caption,
            glyph: typeof item.key === 'string' ? GLYPHS[item.key] : undefined,
            fn: null,
          };
          entries.set(option, item);
          return option;
        }),
      }));
      const anchor = moreAnchor(bodyRef.current, options.position);
      setMore({
        groups,
        entries,
        position: placeOnEdge(
          anchor,
          { width: AGG_MENU_WIDTH, height: aggregationMenuHeight(groups) },
          frame.getBounds(),
          { align: 'end', screen: boundsOf(null) },
        ),
        trigger: document.activeElement instanceof HTMLElement ? document.activeElement : null,
        onClose: options.onClose,
      });
      return null;
    },
    [frame],
  );
  const closeMore = () => {
    more?.onClose?.();
    setMore(null);
  };

  return (
    <StepView $hidden={hidden} data-testid="csdk-formula-editor-ranked-view">
      <RankedByBody ref={bodyRef} tabIndex={-1}>
        {formula && onEditFormula && (
          <StepBand>
            <BandColumn role="group" aria-label={t('filterEditor.labels.rankedBy')}>
              <BandText>
                <BandLabel>{t('filterEditor.labels.rankedBy')}</BandLabel>
                <BandFx />
                <BandFormula ref={formulaRef} data-cut={cut || undefined}>
                  <FormulaText text={formula.name} />
                </BandFormula>
              </BandText>
              <PencilButton
                type="button"
                title={t('formulaEditor.filter.rankedBy.editFormula')}
                aria-label={t('formulaEditor.filter.rankedBy.editFormula')}
                onClick={() => onEditFormula(formula)}
              >
                <PencilIcon size={16} color={T.iconPrimary} />
              </PencilButton>
            </BandColumn>
          </StepBand>
        )}
        <BrowserColumn>
          {dataSources.length > 0 && (
            <MenuProvider onBeforeMenuOpen={drawMore}>
              <AddMeasureDataBrowser
                dataSources={dataSources}
                initialDataSource={dataSources[0]}
                onMeasureCreated={onPick}
                onCreateFormula={onCreateFormula}
                selectedMeasure={current}
              />
            </MenuProvider>
          )}
        </BrowserColumn>
      </RankedByBody>
      <StepFooter>
        <StepNote>
          {t(
            formula && onEditFormula
              ? 'formulaEditor.filter.rankedBy.byFormula'
              : 'formulaEditor.filter.rankedBy.byField',
            { name, interpolation: { escapeValue: false } },
          )}
        </StepNote>
        <StepBackButton
          type="button"
          onClick={onBack}
          data-testid="csdk-formula-editor-back-button"
        >
          {t('formulaEditor.common.back')}
        </StepBackButton>
      </StepFooter>
      {more && (
        <AggregationMenu
          groups={more.groups}
          position={more.position}
          trigger={more.trigger}
          onSelect={(option) => {
            const item = more.entries.get(option);
            closeMore();
            item?.onClick?.();
          }}
          onClose={closeMore}
        />
      )}
    </StepView>
  );
}

// The step's body and footer as the frame's own rows, or hidden while a level is over it.
const StepView = styled.div<{ $hidden: boolean }>`
  display: ${({ $hidden }) => ($hidden ? 'none' : 'contents')};
`;
/** The band, when there is one, over the browser's column. */
const RankedByBody = styled(StepBody)`
  flex-direction: column;
  justify-content: flex-start;
`;
/** The band's content in the steps' column: the formula's lines, and the pencil beside them. */
const BandColumn = styled.div`
  box-sizing: border-box;
  max-width: ${STEP_COLUMN_WIDTH}px;
  margin: 0 auto;
  padding: 10px ${STEP_COLUMN_SIDE}px;
  display: flex;
  align-items: center;
  gap: 12px;
`;
/** The label, fx and the formula, level on the formula's first line. */
const BandText = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  line-height: 20px;
`;
const BandLabel = styled.span`
  flex: none;
  margin-right: 4px;
  font-family: ${T.fontDisplay};
  font-size: 11px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${T.textSecondary};
`;
/** The mark of a formula, as the filter's Ranked by field has it, centred on the band's 20 px line. */
const BandFx = styled(FormulaMark)`
  height: 20px;
  color: ${T.textPrimary};
`;
/**
 * The formula in the editor's colours, two lines at most — a line with a chip is 22 px, its border
 * on the line's 20 — and past them, the second fades out.
 */
const BandFormula = styled.span`
  flex: 1;
  min-width: 0;
  max-height: 44px;
  overflow: hidden;
  overflow-wrap: anywhere;
  font-family: ${T.fontCode};
  font-size: 11px;
  line-height: 20px;
  color: ${T.textPrimary};
  &[data-cut] {
    mask-image: linear-gradient(to bottom, #000 22px, transparent 44px);
  }
`;
/** The steps' column, as tall as the frame; the data browser brings part of its sides. */
const BrowserColumn = styled.div`
  box-sizing: border-box;
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: ${STEP_COLUMN_WIDTH}px;
  align-self: center;
  padding: 0 ${STEP_COLUMN_SIDE - BROWSER_SIDE}px;
  display: flex;
  flex-direction: column;
`;
