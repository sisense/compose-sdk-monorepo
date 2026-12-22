import type { CSSProperties, FunctionComponent, ReactNode } from 'react';
import { useLayoutEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { getQueryPillTooltipModel } from './compose-code-to-readable';
import { countRelationsTooltipLines, FilterRelationsTooltip } from './filter-relations-tooltip';
import { GroupedFilterTooltip } from './grouped-filter-tooltip';
import {
  QUERY_PILL_LABEL_STYLE,
  QUERY_TOOLTIP_LABEL_STYLE,
} from './query-definition-style-constants';
import { QueryPillBubbleTooltip } from './query-pill-bubble-tooltip';
import { truncatePillLabel } from './truncate-pill-label';
import type { QueryPillCategory, QueryPillItem } from './types';

/**
 * Fixed chip styling — intentionally not tied to theme (product/design spec).
 */
const PILL_COLORS: Record<QueryPillCategory, { bg: string; text: string }> = {
  measure: { bg: '#d0f1e1', text: '#131F29' },
  dimension: { bg: '#ebe9fe', text: '#131F29' },
  filter: { bg: '#cce3f3', text: '#131F29' },
  operator: { bg: '#ebe9fe', text: '#131F29' },
};

function TooltipRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <strong style={QUERY_TOOLTIP_LABEL_STYLE}>{`${label}:`}</strong> {value}
    </div>
  );
}

function tooltipTitleFromModel(
  model: NonNullable<ReturnType<typeof getQueryPillTooltipModel>>,
  t: (key: string) => string,
): ReactNode {
  return (
    <div
      className="csdk-m-0 csdk-max-h-64 csdk-overflow-auto csdk-whitespace-pre-wrap csdk-break-all"
      style={{ margin: 0 }}
    >
      <TooltipRow label={t('queryDefinition.tooltipType')} value={model.typeLabel} />
      {model.showColumnInTooltip ? (
        <TooltipRow label={t('queryDefinition.tooltipColumn')} value={model.column} />
      ) : null}
      {model.showFormulaInTooltip ? (
        <TooltipRow label={t('queryDefinition.tooltipFormula')} value={model.formula} />
      ) : null}
    </div>
  );
}

/** Ellipsizes the label of a pill whose width is bounded by its container. */
const WIDTH_TRUNCATED_LABEL_STYLE: CSSProperties = {
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

/** Lets a pill shrink with its container instead of overflowing it. */
const SHRINKABLE_STYLE: CSSProperties = { display: 'flex', minWidth: 0, maxWidth: '100%' };

/**
 * Tracks whether an element's content is clipped (wider than the element), so a width-truncated
 * label can reveal its full text on hover and focus.
 *
 * @param element - The element to watch. Passed as state from a callback ref, so a replaced node is
 *   observed instead of the detached one.
 * @param enabled - When `false`, nothing is observed and the result is `false`.
 * @param label - Displayed label. A change remeasures clipping. ResizeObserver still covers
 * container-size changes that leave the label the same.
 * @returns Whether the element is currently clipped.
 */
function useIsClipped(element: HTMLElement | null, enabled: boolean, label: string): boolean {
  const [clipped, setClipped] = useState(false);

  useLayoutEffect(() => {
    if (!enabled || !element) {
      return undefined;
    }
    const update = () => setClipped(element.scrollWidth > element.clientWidth);
    update();
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, enabled, label]);

  // A disabled or missing label is never clipped, whatever was measured before.
  return enabled && element !== null && clipped;
}

/**
 * Props for {@link QueryPill}.
 */
export interface QueryPillProps {
  item: QueryPillItem;
  showTooltip?: boolean;
  tooltipBoundaryElement?: HTMLElement | null;
  /**
   * Maximum number of characters shown in the pill label before truncation.
   * When `0` or omitted, the full label is shown.
   */
  maxLength?: number;
  /** `'compact'` fits the pill to a single line of body text. Defaults to `'default'`. */
  size?: 'default' | 'compact';
  /**
   * When `true`, the pill shrinks with its container and ellipsizes its label by width. A clipped
   * pill shows its full label in the tooltip and can be focused with the keyboard.
   * Defaults to `false`: the pill keeps its natural width.
   */
  truncateToWidth?: boolean;
}

/**
 * Read-only query-definition pill; JSON tooltip is a portal bubble with a real triangle.
 *
 * @param props - The pill item, its label truncation and its tooltip settings.
 * @returns The pill, wrapped in its tooltip unless the tooltip is off or there is nothing to show.
 */
export const QueryPill: FunctionComponent<QueryPillProps> = (props) => {
  const {
    item,
    showTooltip = true,
    tooltipBoundaryElement,
    maxLength = 0,
    ...presentation
  } = props;
  const { t } = useTranslation();
  const truncateToWidth = presentation.truncateToWidth ?? false;
  const [labelElement, setLabelElement] = useState<HTMLSpanElement | null>(null);
  const displayLabel = useMemo(
    () => truncatePillLabel(item.label, maxLength),
    [item.label, maxLength],
  );
  const clipped = useIsClipped(labelElement, truncateToWidth, displayLabel);
  const { bg, text } = item.color ?? PILL_COLORS[item.category];
  const isTruncated = displayLabel !== item.label;
  const groupedTooltipLines = item.groupedTooltipLines;
  const relationsTooltip = item.relationsTooltip;
  const tooltipModel = useMemo(
    () => (groupedTooltipLines || relationsTooltip ? null : getQueryPillTooltipModel(item)),
    [groupedTooltipLines, relationsTooltip, item],
  );
  const [tipOpen, setTipOpen] = useState(false);
  const tooltipTitle = relationsTooltip ? (
    <FilterRelationsTooltip node={relationsTooltip} />
  ) : groupedTooltipLines ? (
    groupedTooltipLines.length === 0 ? null : (
      <GroupedFilterTooltip lines={groupedTooltipLines} open={tipOpen} />
    )
  ) : tooltipModel === null ? null : (
    tooltipTitleFromModel(tooltipModel, t)
  );
  const tooltipContent: ReactNode =
    clipped && showTooltip ? (
      <>
        <div style={QUERY_TOOLTIP_LABEL_STYLE}>{item.label}</div>
        {tooltipTitle}
      </>
    ) : (
      tooltipTitle
    );
  const preferBelow = relationsTooltip
    ? countRelationsTooltipLines(relationsTooltip) > 3
    : groupedTooltipLines
    ? groupedTooltipLines.length > 3
    : tooltipModel
    ? (tooltipModel.layoutText ?? '').split('\n').length > 3
    : false;

  const pill = (
    <span
      className={`csdk-inline-flex csdk-min-h-min csdk-items-center csdk-rounded csdk-px-2 ${
        presentation.size === 'compact' ? 'csdk-py-px' : 'csdk-py-1'
      } csdk-font-normal csdk-whitespace-nowrap csdk-max-w-full`}
      style={{
        backgroundColor: bg,
        color: text,
        overflow: truncateToWidth ? 'hidden' : 'visible',
        ...(truncateToWidth ? { minWidth: 0 } : {}),
        ...QUERY_PILL_LABEL_STYLE,
      }}
      // The native title recovers a cut label where no rich tooltip shows it.
      title={isTruncated || (clipped && !showTooltip) ? item.label : undefined}
    >
      {truncateToWidth ? (
        <span ref={setLabelElement} style={WIDTH_TRUNCATED_LABEL_STYLE}>
          {displayLabel}
        </span>
      ) : (
        displayLabel
      )}
    </span>
  );

  if (!showTooltip || tooltipContent === null) {
    return pill;
  }

  return (
    <QueryPillBubbleTooltip
      open={tipOpen}
      onOpenChange={setTipOpen}
      content={tooltipContent}
      preferBelow={preferBelow}
      boundaryElement={tooltipBoundaryElement}
    >
      <span
        className="csdk-cursor-default"
        style={truncateToWidth ? SHRINKABLE_STYLE : undefined}
        tabIndex={clipped ? 0 : undefined}
      >
        {pill}
      </span>
    </QueryPillBubbleTooltip>
  );
};
