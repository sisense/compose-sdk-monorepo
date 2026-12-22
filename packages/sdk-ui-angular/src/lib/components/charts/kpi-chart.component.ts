import type { AfterViewInit, ElementRef, OnChanges, OnDestroy } from '@angular/core';
import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import {
  KpiChart as KpiChartPreact,
  type KpiChartProps as KpiChartPropsPreact,
} from '@sisense/sdk-ui-preact';

import { injectTypedChartMount, rootId, styles, template } from '../../component-wrapper-helpers';
import type {
  KpiChartEventProps,
  WithoutPreactChartEventProps,
} from '../../types/chart-event-props';
import type { KpiDataPointEvent } from '../../types/data-point';

/**
 * Props of the {@link KpiChartComponent} component.
 *
 * @public
 */
export interface KpiChartProps
  extends WithoutPreactChartEventProps<KpiChartPropsPreact>,
    KpiChartEventProps {}

/**
 * An Angular component that displays a single headline metric as a card, optionally with a
 * sparkline of its trend and a readout comparing it against a baseline.
 *
 * Given just a measure, the card shows that number on its own. Adding a `category` — typically
 * a date dimension — gives it a sparkline and a caption for the period being shown. Adding a
 * `comparison` makes it also report how the metric moved: against the previous period, against
 * a second measure, or against a target.
 *
 * @example
 * ```ts
 * import { Component } from '@angular/core';
 * import * as DM from './sample-ecommerce';
 * import { measureFactory } from '@sisense/sdk-data';
 *
 * @Component({
 *   selector: 'code-example',
 *   template: `
 *     <csdk-kpi-chart
 *       [dataSet]="DM.DataSource"
 *       [dataOptions]="dataOptions"
 *       [styleOptions]="styleOptions"
 *     ></csdk-kpi-chart>
 *   `,
 * })
 * export class CodeExample {
 *   DM = DM;
 *   dataOptions = {
 *     value: measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue'),
 *     category: DM.Commerce.Date.Months,
 *     comparison: { type: 'previous-period' },
 *   };
 *   styleOptions = {
 *     sparkline: { chartType: 'area' },
 *     height: 250,
 *   };
 * }
 * ```
 * <img src="media://kpi-chart-example-1.png" width="400px" />
 * @group Charts
 * @public
 */
@Component({
  standalone: false,
  selector: 'csdk-kpi-chart',
  template,
  styles,
})
export class KpiChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  /**
   * @internal
   */
  @ViewChild(rootId)
  preactRef!: ElementRef<HTMLDivElement>;

  /**
   * {@inheritDoc @sisense/sdk-ui!KpiChartProps.dataSet}
   *
   * @category Data
   */
  @Input()
  dataSet: KpiChartProps['dataSet'];

  /**
   * {@inheritDoc @sisense/sdk-ui!KpiChartProps.dataOptions}
   *
   * @category Chart
   */
  @Input()
  dataOptions!: KpiChartProps['dataOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!KpiChartProps.filters}
   *
   * @category Data
   */
  @Input()
  filters: KpiChartProps['filters'];

  /**
   * {@inheritDoc @sisense/sdk-ui!KpiChartProps.highlights}
   *
   * @category Data
   */
  @Input()
  highlights: KpiChartProps['highlights'];

  /**
   * {@inheritDoc @sisense/sdk-ui!KpiChartProps.styleOptions}
   *
   * @category Chart
   */
  @Input()
  styleOptions: KpiChartProps['styleOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!KpiChartProps.onBeforeRender}
   *
   * @category Callbacks
   */
  @Input()
  beforeRender: KpiChartProps['beforeRender'];

  /**
   * {@inheritDoc  @sisense/sdk-ui!KpiChartProps.onDataReady}
   *
   * @category Callbacks
   */
  @Input()
  dataReady: KpiChartProps['dataReady'];

  /**
   * {@inheritDoc @sisense/sdk-ui!KpiChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  @Output()
  dataPointClick = new EventEmitter<KpiDataPointEvent>();

  /**
   * {@inheritDoc @sisense/sdk-ui!KpiChartProps.onDataPointContextMenu}
   *
   * @category Callbacks
   */
  @Output()
  dataPointContextMenu = new EventEmitter<KpiDataPointEvent>();

  private readonly chartMount = injectTypedChartMount(this, KpiChartPreact);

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
