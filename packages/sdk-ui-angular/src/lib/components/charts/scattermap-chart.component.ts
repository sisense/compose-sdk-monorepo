import type { AfterViewInit, ElementRef, OnChanges, OnDestroy } from '@angular/core';
import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import {
  ScattermapChart as ScattermapChartPreact,
  type ScattermapChartProps as ScattermapChartPropsPreact,
} from '@sisense/sdk-ui-preact';

import { injectTypedChartMount, rootId, styles, template } from '../../component-wrapper-helpers';
import type {
  ScattermapChartEventProps,
  WithoutPreactChartEventProps,
} from '../../types/chart-event-props';
import type { ScattermapDataPointEvent } from '../../types/data-point';

/**
 * Props of the {@link ScattermapChartComponent}.
 *
 * @public
 */
export interface ScattermapChartProps
  extends WithoutPreactChartEventProps<ScattermapChartPropsPreact>,
    ScattermapChartEventProps {}

/**
 * An Angular component that allows to visualize geographical data as data points on a map.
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
 *     <csdk-scattermap-chart [dataSet]="DM.DataSource" [dataOptions]="dataOptions"></csdk-scattermap-chart>
 *   `,
 * })
 * export class CodeExample {
 *   DM = DM;
 *   dataOptions = {
 *     geo: [DM.Country.Country],
 *     size: measureFactory.sum(DM.Commerce.Cost, 'Size by Cost'),
 *     colorBy: {
 *       column: measureFactory.rank(measureFactory.sum(DM.Commerce.Revenue, 'Color by Revenue Rank')),
 *       color: { type: 'range', steps: 7, minColor: '#cf9270', maxColor: '#3900b3' },
 *     },
 *     details: DM.Brand.Brand,
 *   };
 * }
 * ```
 * <img src="media://scattermap-chart-example-1.png" width="700px" />
 * @group Charts
 * @public
 */
@Component({
  standalone: false,
  selector: 'csdk-scattermap-chart',
  template,
  styles,
})
export class ScattermapChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  /**
   * @internal
   */
  @ViewChild(rootId)
  preactRef!: ElementRef<HTMLDivElement>;

  /**
   * {@inheritDoc @sisense/sdk-ui!ScattermapChartProps.dataSet}
   *
   * @category Data
   */
  @Input()
  dataSet: ScattermapChartProps['dataSet'];

  /**
   * {@inheritDoc @sisense/sdk-ui!ScattermapChartProps.dataOptions}
   *
   * @category Chart
   */
  @Input()
  dataOptions!: ScattermapChartProps['dataOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!ScattermapChartProps.filters}
   *
   * @category Data
   */
  @Input()
  filters: ScattermapChartProps['filters'];

  /**
   * {@inheritDoc @sisense/sdk-ui!ScattermapChartProps.highlights}
   *
   * @category Data
   */
  @Input()
  highlights: ScattermapChartProps['highlights'];

  /**
   * {@inheritDoc @sisense/sdk-ui!ScattermapChartProps.styleOptions}
   *
   * @category Chart
   */
  @Input()
  styleOptions: ScattermapChartProps['styleOptions'];

  /**
   * {@inheritDoc  @sisense/sdk-ui!ScattermapChartProps.onDataReady}
   *
   * @category Callbacks
   */
  @Input()
  dataReady: ScattermapChartProps['dataReady'];

  /**
   * {@inheritDoc @sisense/sdk-ui!ScattermapChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  @Output()
  dataPointClick = new EventEmitter<ScattermapDataPointEvent>();

  private readonly chartMount = injectTypedChartMount(this, ScattermapChartPreact);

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
