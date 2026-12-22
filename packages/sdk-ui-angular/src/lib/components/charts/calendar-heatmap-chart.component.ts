import type { AfterViewInit, ElementRef, OnChanges, OnDestroy } from '@angular/core';
import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import {
  CalendarHeatmapChart as CalendarHeatmapChartPreact,
  type CalendarHeatmapChartProps as CalendarHeatmapChartPropsPreact,
} from '@sisense/sdk-ui-preact';

import { injectTypedChartMount, rootId, styles, template } from '../../component-wrapper-helpers';
import type {
  CalendarHeatmapChartEventProps,
  WithoutPreactChartEventProps,
} from '../../types/chart-event-props';
import type {
  CalendarHeatmapDataPointEvent,
  CalendarHeatmapDataPointsEvent,
} from '../../types/data-point';

/**
 * Props of the {@link CalendarHeatmapChartComponent} component.
 *
 * @public
 */
export interface CalendarHeatmapChartProps
  extends WithoutPreactChartEventProps<CalendarHeatmapChartPropsPreact>,
    CalendarHeatmapChartEventProps {}

/**
 * A component that visualizes values over days in a calendar-like view,
 * making it easy to identify daily patterns or anomalies.
 *
 * @example
 * ```ts
 * import { Component } from '@angular/core';
 * import { measureFactory } from '@sisense/sdk-data';
 * import * as DM from './sample-ecommerce';
 *
 * @Component({
 *   selector: 'code-example',
 *   template: `
 *     <csdk-calendar-heatmap-chart
 *       [dataSet]="DM.DataSource"
 *       [dataOptions]="dataOptions"
 *       [styleOptions]="styleOptions"
 *     ></csdk-calendar-heatmap-chart>
 *   `,
 * })
 * export class CodeExample {
 *   DM = DM;
 *   dataOptions = {
 *     date: DM.Commerce.Date.Days,
 *     value: { column: measureFactory.sum(DM.Commerce.Quantity, 'Total Quantity') },
 *   };
 *   styleOptions = { viewType: 'quarter' as const };
 * }
 * ```
 * <img src="media://calendar-heatmap-chart-example-1.png" width="700px" />
 * @group Charts
 * @public
 */
@Component({
  standalone: false,
  selector: 'csdk-calendar-heatmap-chart',
  template,
  styles,
})
export class CalendarHeatmapChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  /**
   * @internal
   */
  @ViewChild(rootId)
  preactRef!: ElementRef<HTMLDivElement>;

  /**
   * {@inheritDoc @sisense/sdk-ui!CalendarHeatmapChartProps.dataSet}
   *
   * @category Data
   */
  @Input()
  dataSet: CalendarHeatmapChartProps['dataSet'];

  /**
   * {@inheritDoc @sisense/sdk-ui!CalendarHeatmapChartProps.dataOptions}
   *
   * @category Chart
   */
  @Input()
  dataOptions!: CalendarHeatmapChartProps['dataOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!CalendarHeatmapChartProps.filters}
   *
   * @category Data
   */
  @Input()
  filters: CalendarHeatmapChartProps['filters'];

  /**
   * {@inheritDoc @sisense/sdk-ui!CalendarHeatmapChartProps.highlights}
   *
   * @category Data
   */
  @Input()
  highlights: CalendarHeatmapChartProps['highlights'];

  /**
   * {@inheritDoc @sisense/sdk-ui!CalendarHeatmapChartProps.styleOptions}
   *
   * @category Chart
   */
  @Input()
  styleOptions: CalendarHeatmapChartProps['styleOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!CalendarHeatmapChartProps.onBeforeRender}
   *
   * @category Callbacks
   */
  @Input()
  beforeRender: CalendarHeatmapChartProps['beforeRender'];

  /**
   * {@inheritDoc  @sisense/sdk-ui!CalendarHeatmapChartProps.onDataReady}
   *
   * @category Callbacks
   */
  @Input()
  dataReady: CalendarHeatmapChartProps['dataReady'];

  /**
   * {@inheritDoc @sisense/sdk-ui!CalendarHeatmapChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  @Output()
  dataPointClick = new EventEmitter<CalendarHeatmapDataPointEvent>();

  /**
   * {@inheritDoc @sisense/sdk-ui!CalendarHeatmapChartProps.onDataPointContextMenu}
   *
   * @category Callbacks
   */
  @Output()
  dataPointContextMenu = new EventEmitter<CalendarHeatmapDataPointEvent>();

  /**
   * {@inheritDoc @sisense/sdk-ui!CalendarHeatmapChartProps.onDataPointsSelected}
   *
   * @category Callbacks
   */
  @Output()
  dataPointsSelect = new EventEmitter<CalendarHeatmapDataPointsEvent>();

  private readonly chartMount = injectTypedChartMount(this, CalendarHeatmapChartPreact);

  /**
   * @internal
   */
  ngAfterViewInit() {
    this.chartMount.render();
  }

  /**
   * @internal
   */
  ngOnChanges() {
    this.chartMount.render();
  }

  /**
   * @internal
   */
  ngOnDestroy() {
    this.chartMount.destroy();
  }
}
