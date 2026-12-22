import { useState } from 'react';
import React from 'react';

import styled from '@emotion/styled';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Button from '@mui/material/Button';

import type { DrilldownWidget } from '@/domains/drilldown/components/drilldown-widget';
import { asSisenseComponent } from '@/infra/decorators/component-decorators/as-sisense-component';
import type { DrilldownBreadcrumbsProps } from '@/props';

import { DrilldownBreadcrumbsNavigation } from './drilldown-breadcrumbs-navigation.js';
import useButtons from './use-buttons.js';
import DrillPopper from './use-popper.js';
import { useThemeForBreadcrumbs } from './use-theme-for-breadcrumbs.js';

interface DrillButtonProps {
  isActive: boolean;
  isLastActive: boolean;
  filterDisplayValue: string[];
  handleMouseEnter: (event: React.MouseEvent<HTMLElement>) => void;
  handleMouseLeave: () => void;
  handleClick: () => void;
  themeProps: ThemeProps;
  popperParams?: {
    filterDisplayValues: string[];
    anchorEl: HTMLElement;
  } | null;
  index: number;
}
interface ThemeProps {
  primaryTextColor: string;
  secondaryTextColor: string;
  fontFamily: string;
  backgroundColor: string;
  brandColor: string;
  primaryButtonTextColor: string;
  chartBackgroundColor: string;
  activeDrillBackgroundColor: string;
  activeDrillHoverBackgroundColor: string;
}

interface StyledButtonProps {
  theme: ThemeProps;
  active: string;
  index: number;
}

export const BREADCRUMBS_BORDER_COLOR = '#F2F2F2';

const StyledDrillButton = styled(Button)<StyledButtonProps>`
  && {
    font-family: ${({ theme }) => theme.fontFamily};
    position: relative;
    border-radius: 0;
    border: 1px solid ${BREADCRUMBS_BORDER_COLOR};
    border-right: none;
    color: ${({ active, theme }) =>
      active === 'true' ? theme.primaryTextColor : theme.secondaryTextColor};
    background-color: ${({ active, theme }) =>
      active === 'true' ? theme.activeDrillBackgroundColor : theme.chartBackgroundColor};
    padding-right: 1.25rem;
    padding-left: 1.875rem;
    height: 1.64rem;
    font-size: 13px;
    text-transform: none;
    transition: background-color 0.2s, border-color 0.2s, color 0.2s;
    white-space: nowrap;
    cursor: ${({ active }) => (active === 'true' ? 'pointer' : 'auto')};
    margin-right: ${({ active }) => (active === 'true' ? '5px' : '0px')};

    &:hover {
      background-color: ${({ active, theme }) =>
        active === 'true' ? theme.activeDrillHoverBackgroundColor : theme.chartBackgroundColor};
      border: 1px solid ${BREADCRUMBS_BORDER_COLOR};
      border-right: none;
    }

    .MuiTouchRipple-root {
      display: none;
    }
  }
`;

const StyledBreadcrumbs = styled(Breadcrumbs)`
  .MuiBreadcrumbs-ol {
    flex-wrap: nowrap;
    overflow: hidden;
  }
  .MuiBreadcrumbs-separator {
    display: none;
  }
`;

const DrillButton: React.FC<DrillButtonProps> = ({
  isActive,
  filterDisplayValue,
  handleMouseEnter,
  handleMouseLeave,
  handleClick,
  themeProps,
  popperParams,
  index,
}) => {
  return (
    <StyledDrillButton
      theme={themeProps}
      active={isActive.toString()}
      index={index}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
    >
      <span className="flex items-center justify-between">
        <span className="mr-2">
          {filterDisplayValue.slice(0, 2).join(', ')}
          {filterDisplayValue.length > 2 && ', ...'}
        </span>
        {isActive ? (
          <span
            className="csdk-absolute csdk-right-0 csdk-h-[18px] csdk-w-[18px] csdk-top-[3px] csdk-translate-x-1/2 csdk-rotate-45"
            style={{
              backgroundColor:
                filterDisplayValue === popperParams?.filterDisplayValues
                  ? themeProps.activeDrillHoverBackgroundColor
                  : themeProps.activeDrillBackgroundColor,
              borderTop: `1px solid ${BREADCRUMBS_BORDER_COLOR}`,
              borderRight: `1px solid ${BREADCRUMBS_BORDER_COLOR}`,
              transition: 'background-color 0.2s, border-color 0.2s, color 0.2s',
              zIndex: 8,
            }}
          />
        ) : undefined}
        <span
          className={`csdk-absolute ${
            isActive
              ? 'csdk-h-[18px] csdk-w-[18px] csdk-top-[3px] csdk-right-[-15px]'
              : 'csdk-h-[10px] csdk-w-[10px] csdk-top-[7px] csdk-right-[-5px]'
          } csdk-transform translate-x-1/2 csdk-rotate-45`}
          style={{
            backgroundColor: themeProps.chartBackgroundColor,
            borderTop: `1px solid ${BREADCRUMBS_BORDER_COLOR}`,
            borderRight: `1px solid ${BREADCRUMBS_BORDER_COLOR}`,
            zIndex: 7,
            transition: 'background-color 0.2s, border-color 0.2s, color 0.2s',
          }}
        ></span>
      </span>
    </StyledDrillButton>
  );
};

/**
 * Drilldown breadcrumbs component.
 *
 * @example
 * Used as the `breadcrumbsComponent` in a {@link DrilldownWidget} config, so the breadcrumbs
 * can be rendered separately from the chart via `isBreadcrumbsDetached`.
 *
 * ```tsx
 * import { measureFactory } from '@sisense/sdk-data';
 * import { Chart, DataPoint, DrilldownBreadcrumbs, DrilldownWidget } from '@sisense/sdk-ui';
 * import * as DM from './sample-ecommerce';
 *
 * const CodeExample = () => (
 *   <DrilldownWidget
 *     drilldownPaths={[DM.Category.Category, DM.Commerce.Gender, DM.Commerce.Condition]}
 *     initialDimension={DM.Commerce.AgeRange}
 *     config={{ isBreadcrumbsDetached: true, breadcrumbsComponent: DrilldownBreadcrumbs }}
 *   >
 *     {({
 *       drilldownFilters,
 *       drilldownDimension,
 *       onDataPointsSelected,
 *       onContextMenu,
 *       breadcrumbsComponent,
 *     }) => {
 *       const onPointsSelected = (points: DataPoint[], nativeEvent: MouseEvent) => {
 *         onDataPointsSelected(points, nativeEvent);
 *         onContextMenu({ left: nativeEvent.clientX, top: nativeEvent.clientY });
 *       };
 *
 *       return (
 *         <>
 *           <Chart
 *             dataSet={DM.DataSource}
 *             chartType={'column'}
 *             dataOptions={{
 *               category: [drilldownDimension],
 *               value: [measureFactory.sum(DM.Commerce.Revenue)],
 *               breakBy: [],
 *             }}
 *             filters={drilldownFilters}
 *             onDataPointsSelected={onPointsSelected}
 *           />
 *           <div>{breadcrumbsComponent}</div>
 *         </>
 *       );
 *     }}
 *   </DrilldownWidget>
 * );
 *
 * export default CodeExample;
 * ```
 *
 * @group Drilldown
 * @public
 */
export const DrilldownBreadcrumbs: React.FC<DrilldownBreadcrumbsProps> = asSisenseComponent({
  componentName: 'DrilldownBreadcrumbs',
  shouldSkipSisenseContextWaiting: true,
})(
  ({
    filtersDisplayValues,
    currentDimension,
    clearDrilldownSelections,
    sliceDrilldownSelections,
  }) => {
    const [popperParams, setPopoverParams] = useState<{
      filterDisplayValues: string[];
      anchorEl: HTMLElement;
    } | null>(null);
    const [isHovered, setIsHovered] = useState(false);
    const themeProps = useThemeForBreadcrumbs();
    const { CancelButton, CurrentDrillButton } = useButtons({
      clearDrilldownSelections,
      currentDimension,
      isHovered,
      setIsHovered,
      themeProps,
    });
    const handleMouseEnter =
      (filterDisplayValue: string[]) => (event: React.MouseEvent<HTMLElement>) => {
        setIsHovered(true);
        setPopoverParams({
          filterDisplayValues: filterDisplayValue,
          anchorEl: event.currentTarget,
        });
      };

    const handleMouseLeave = () => {
      setIsHovered(false);
      setPopoverParams(null);
    };

    const isActiveDrill = (i: number) => i < filtersDisplayValues.length - 1;
    const isLastActiveDrill = (i: number) => i === filtersDisplayValues.length - 2;

    if (!filtersDisplayValues.length) return null;

    return (
      <div data-testid="drilldown-breadcrumbs">
        <DrilldownBreadcrumbsNavigation currentDimension={currentDimension}>
          <StyledBreadcrumbs
            separator={null}
            sx={{ backgroundColor: themeProps.chartBackgroundColor, padding: '4px' }}
          >
            <CancelButton />
            {filtersDisplayValues.map((filterDisplayValue, i) => {
              const isActive = isActiveDrill(i);
              const isLastActive = isLastActiveDrill(i);
              return (
                <div key={i}>
                  <DrillButton
                    isActive={isActive}
                    isLastActive={isLastActive}
                    filterDisplayValue={filterDisplayValue}
                    handleMouseEnter={handleMouseEnter(filterDisplayValue)}
                    handleMouseLeave={handleMouseLeave}
                    handleClick={() => sliceDrilldownSelections(i + 1)}
                    themeProps={themeProps}
                    popperParams={popperParams}
                    index={i}
                  />
                </div>
              );
            })}
            <CurrentDrillButton />
            <DrillPopper
              popperParams={popperParams}
              currentDimension={currentDimension}
              themeProps={themeProps}
            />
          </StyledBreadcrumbs>
        </DrilldownBreadcrumbsNavigation>
      </div>
    );
  },
);
