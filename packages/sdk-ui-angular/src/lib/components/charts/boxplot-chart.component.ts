import type { AfterViewInit, ElementRef, OnChanges, OnDestroy } from '@angular/core';
import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import {
  BoxplotChart as BoxplotChartPreact,
  type BoxplotChartProps as BoxplotChartPropsPreact,
} from '@sisense/sdk-ui-preact';

import { injectTypedChartMount, rootId, styles, template } from '../../component-wrapper-helpers';
import type {
  BoxplotChartEventProps,
  WithoutPreactChartEventProps,
} from '../../types/chart-event-props';
import type { BoxplotDataPointEvent, BoxplotDataPointsEvent } from '../../types/data-point';

/**
 * Props of the {@link BoxplotChartComponent}.
 *
 * @public
 */
export interface BoxplotChartProps
  extends WithoutPreactChartEventProps<BoxplotChartPropsPreact>,
    BoxplotChartEventProps {}

/**
 * An Angular component representing data in a way that visually describes the distribution
 * variability, and center of a data set along an axis.
 *
 * @example
 * ```ts
 * import { Component } from '@angular/core';
 * import type { BoxplotChartDataOptions } from '@sisense/sdk-ui-angular';
 * import * as DM from './sample-ecommerce';
 *
 * @Component({
 *   selector: 'code-example',
 *   template: `
 *     <csdk-boxplot-chart
 *       [dataSet]="DM.DataSource"
 *       [dataOptions]="dataOptions"
 *       [styleOptions]="styleOptions"
 *     ></csdk-boxplot-chart>
 *   `,
 * })
 * export class CodeExample {
 *   DM = DM;
 *   dataOptions: BoxplotChartDataOptions = {
 *     category: [DM.Commerce.Condition],
 *     value: [{ column: DM.Commerce.Cost, name: 'Total Cost' }],
 *     boxType: 'iqr',
 *     outliersEnabled: true,
 *   };
 *   styleOptions = { subtype: 'boxplot/full' };
 * }
 * ```
 * <img src="media://boxplot-chart-example-1.png" width="700px" />
 * @group Charts
 * @public
 */
@Component({
  standalone: false,
  selector: 'csdk-boxplot-chart',
  template,
  styles,
})
export class BoxplotChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  /**
   * @internal
   */
  @ViewChild(rootId)
  preactRef!: ElementRef<HTMLDivElement>;

  /**
   * {@inheritDoc @sisense/sdk-ui!BoxplotChartProps.dataSet}
   *
   * @category Data
   */
  @Input()
  dataSet: BoxplotChartProps['dataSet'];

  /**
   * {@inheritDoc @sisense/sdk-ui!BoxplotChartProps.dataOptions}
   *
   * @category Chart
   */
  @Input()
  dataOptions!: BoxplotChartProps['dataOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!BoxplotChartProps.filters}
   *
   * @category Data
   */
  @Input()
  filters: BoxplotChartProps['filters'];

  /**
   * {@inheritDoc @sisense/sdk-ui!BoxplotChartProps.highlights}
   *
   * @category Data
   */
  @Input()
  highlights: BoxplotChartProps['highlights'];

  /**
   * {@inheritDoc @sisense/sdk-ui!BoxplotChartProps.styleOptions}
   *
   * @category Chart
   */
  @Input()
  styleOptions: BoxplotChartProps['styleOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!BoxplotChartProps.onBeforeRender}
   *
   * @category Callbacks
   */
  @Input()
  beforeRender: BoxplotChartProps['beforeRender'];

  /**
   * {@inheritDoc  @sisense/sdk-ui!BoxplotChartProps.onDataReady}
   *
   * @category Callbacks
   */
  @Input()
  dataReady: BoxplotChartProps['dataReady'];

  /**
   * {@inheritDoc @sisense/sdk-ui!BoxplotChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  @Output()
  dataPointClick = new EventEmitter<BoxplotDataPointEvent>();

  /**
   * {@inheritDoc @sisense/sdk-ui!BoxplotChartProps.onDataPointContextMenu}
   *
   * @category Callbacks
   */
  @Output()
  dataPointContextMenu = new EventEmitter<BoxplotDataPointEvent>();

  /**
   * {@inheritDoc @sisense/sdk-ui!BoxplotChartProps.onDataPointsSelected}
   *
   * @category Callbacks
   */
  @Output()
  dataPointsSelect = new EventEmitter<BoxplotDataPointsEvent>();

  private readonly chartMount = injectTypedChartMount(this, BoxplotChartPreact);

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
