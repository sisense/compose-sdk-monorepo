import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import type { TooltipProps } from '@mui/material/Tooltip';
import Tooltip from '@mui/material/Tooltip';
import type { Filter } from '@sisense/sdk-data';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import type { FilterRelationsRules } from '@/shared/utils/filter-relations';
import { getFilterRelationsDescription } from '@/shared/utils/filter-relations';

import { generateTooltipLines } from './tooltip-utils.js';

type FilterRelationsTooltipProps = {
  /** AND/OR relations between the filters. */
  relations: FilterRelationsRules;
  /** Filters the relations refer to. */
  filters: Filter[];
  /** Element that opens the tooltip on hover. */
  children: React.ReactElement;
};

/**
 * Tooltip that shows the AND/OR formula of the filter relations, one operand or operator per line.
 *
 * @param props - {@link FilterRelationsTooltipProps}.
 * @returns The children wrapped in the tooltip.
 */
export function FilterRelationsTooltip(props: FilterRelationsTooltipProps) {
  const { relations, filters, children } = props;
  const { themeSettings } = useThemeContext();
  return (
    <StyledMuiTooltip
      title={<FilterRelationsTooltipContent relations={relations} filters={filters} />}
      placement="bottom"
      arrow
      theme={themeSettings}
    >
      {children}
    </StyledMuiTooltip>
  );
}

const StyledMuiTooltip = styled(({ className, ...props }: TooltipProps & Themable) => (
  <Tooltip {...props} classes={{ popper: className }} />
))`
    & .MuiTooltip-tooltip {
      background-color: #fff; // Fusion has static background color for tooltip
      color: #5b6372; // Fusion has static color for text
      line-height: 18px;
      font-size: 13px;
      padding: 15px;
      max-width: 300px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15); Floating effect
    }

    & .MuiTooltip-arrow {
      color: #fff; // Matches the background color of the tooltip
    }
  `;

function FilterRelationsTooltipContent({
  relations,
  filters,
}: {
  relations: FilterRelationsRules;
  filters: Filter[];
}) {
  const { t } = useTranslation();
  const filterRelationsDescription = getFilterRelationsDescription(relations, filters);
  return (
    <div data-testid="filter-relations-tooltip">
      {generateTooltipLines(filterRelationsDescription, t).map((tooltipLine) => (
        <>
          <span>{tooltipLine}</span>
          <br />
        </>
      ))}
    </div>
  );
}
