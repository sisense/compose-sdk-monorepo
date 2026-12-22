import type { AfterViewInit, ElementRef, OnChanges, OnDestroy } from '@angular/core';
import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import {
  BarChart as BarChartPreact,
  type BarChartProps as BarChartPropsPreact,
} from '@sisense/sdk-ui-preact';

import { injectTypedChartMount, rootId, styles, template } from '../../component-wrapper-helpers';
import type {
  RegularChartEventProps,
  WithoutPreactChartEventProps,
} from '../../types/chart-event-props';
import type { DataPointEvent, DataPointsEvent } from '../../types/data-point';

/**
 * Props of the {@link BarChartComponent}.
 *
 * @public
 */
export interface BarChartProps
  extends WithoutPreactChartEventProps<BarChartPropsPreact>,
    RegularChartEventProps {}

/**
 * A component representing categorical data with horizontal rectangular bars,
 * whose lengths are proportional to the values that they represent.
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
 *     <csdk-bar-chart [dataSet]="DM.DataSource" [dataOptions]="dataOptions"></csdk-bar-chart>
 *   `,
 * })
 * export class CodeExample {
 *   DM = DM;
 *   dataOptions = {
 *     category: [DM.Commerce.Date.Years],
 *     value: [measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')],
 *     breakBy: [DM.Commerce.Condition],
 *   };
 * }
 * ```
 * <img src="media://bar-chart-example-1.png" width="700px" />
 * @group Charts
 * @public
 */
@Component({
  standalone: false,
  selector: 'csdk-bar-chart',
  template,
  styles,
})
export class BarChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  /**
   * @internal
   */
  @ViewChild(rootId)
  preactRef!: ElementRef<HTMLDivElement>;

  /**
   * {@inheritDoc @sisense/sdk-ui!BarChartProps.dataSet}
   *
   * @category Data
   */
  @Input()
  dataSet: BarChartProps['dataSet'];

  /**
   * {@inheritDoc @sisense/sdk-ui!BarChartProps.dataOptions}
   *
   * @category Chart
   */
  @Input()
  dataOptions!: BarChartProps['dataOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!BarChartProps.filters}
   *
   * @category Data
   */
  @Input()
  filters: BarChartProps['filters'];

  /**
   * {@inheritDoc @sisense/sdk-ui!BarChartProps.highlights}
   *
   * @category Data
   */
  @Input()
  highlights: BarChartProps['highlights'];

  /**
   * {@inheritDoc @sisense/sdk-ui!BarChartProps.styleOptions}
   *
   * @category Chart
   */
  @Input()
  styleOptions: BarChartProps['styleOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!BarChartProps.onBeforeRender}
   *
   * @category Callbacks
   */
  @Input()
  beforeRender: BarChartProps['beforeRender'];

  /**
   * {@inheritDoc  @sisense/sdk-ui!BarChartProps.onDataReady}
   *
   * @category Callbacks
   */
  @Input()
  dataReady: BarChartProps['dataReady'];

  /**
   * {@inheritDoc @sisense/sdk-ui!BarChartProps.onDataPointClick}
   *
   * @category Callbacks
   */
  @Output()
  dataPointClick = new EventEmitter<DataPointEvent>();

  /**
   * {@inheritDoc @sisense/sdk-ui!BarChartProps.onDataPointContextMenu}
   *
   * @category Callbacks
   */
  @Output()
  dataPointContextMenu = new EventEmitter<DataPointEvent>();

  /**
   * {@inheritDoc @sisense/sdk-ui!BarChartProps.onDataPointsSelected}
   *
   * @category Callbacks
   */
  @Output()
  dataPointsSelect = new EventEmitter<DataPointsEvent>();

  private readonly chartMount = injectTypedChartMount(this, BarChartPreact);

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
