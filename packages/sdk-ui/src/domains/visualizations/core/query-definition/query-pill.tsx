import type { FunctionComponent, ReactNode } from 'react';
import { useMemo, useState } from 'react';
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
  const { bg, text } = item.color ?? PILL_COLORS[item.category];
  const displayLabel = useMemo(
    () => truncatePillLabel(item.label, maxLength),
    [item.label, maxLength],
  );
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
        overflow: 'visible',
        ...QUERY_PILL_LABEL_STYLE,
      }}
      title={isTruncated ? item.label : undefined}
    >
      {displayLabel}
    </span>
  );

  if (!showTooltip || tooltipTitle === null) {
    return pill;
  }

  return (
    <QueryPillBubbleTooltip
      open={tipOpen}
      onOpenChange={setTipOpen}
      content={tooltipTitle}
      preferBelow={preferBelow}
      boundaryElement={tooltipBoundaryElement}
    >
      <span className="csdk-cursor-default">{pill}</span>
    </QueryPillBubbleTooltip>
  );
};
