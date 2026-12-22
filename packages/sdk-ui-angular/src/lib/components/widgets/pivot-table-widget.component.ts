import type { AfterViewInit, ElementRef, OnChanges, OnDestroy } from '@angular/core';
import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import {
  PivotTableWidget as PivotTableWidgetPreact,
  type PivotTableWidgetProps as PivotTableWidgetPropsPreact,
} from '@sisense/sdk-ui-preact';
import { ComponentAdapter } from '@sisense/sdk-ui-preact/internal';

import {
  createPluginContextConnector,
  createSisenseContextConnector,
  createThemeContextConnector,
  rootId,
  styles,
  template,
} from '../../component-wrapper-helpers';
import { SisenseContextService } from '../../services';
import { ThemeService } from '../../services';
import type {
  Arguments,
  PivotTableDataPointEvent,
  PivotTableEventProps,
  WithoutPreactChartEventProps,
} from '../../types';
import type { PivotTableComponent } from '../charts/pivot-table.component';
import { type PivotTableWidgetConfig } from './widget-config';

/**
 * Props of the {@link PivotTableWidgetComponent}.
 *
 * @public
 */
export interface PivotTableWidgetProps
  extends Omit<WithoutPreactChartEventProps<PivotTableWidgetPropsPreact>, 'config'>,
    PivotTableEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.config}
   *
   * @category Widget
   */
  config?: PivotTableWidgetConfig;
}

/**
 * The Pivot Table Widget component extends the {@link PivotTableComponent} component to support widget features,
 * including a header, widget style options, and more.
 *
 * @example
 * ```html
 * <csdk-pivot-table-widget
 *  [dataSource]="pivotProps.dataSource"
 *  [dataOptions]="pivotProps.dataOptions"
 *  [filters]="pivotProps.filters"
 *  [styleOptions]="pivotProps.styleOptions"
 *  [title]="pivotProps.title"
 *  [description]="pivotProps.description"
 * />
 * ```
 * ```ts
 * import { Component } from '@angular/core';
 * import { type PivotTableWidgetProps } from '@sisense/sdk-ui-angular';
 * import { measureFactory, filterFactory } from '@sisense/sdk-data';
 * import * as DM from '../../assets/sample-ecommerce';
 *
 * @Component({
 *  selector: 'app-analytics',
 *  templateUrl: './analytics.component.html',
 *  styleUrls: ['./analytics.component.scss'],
 * })
 * export class AnalyticsComponent {
 *
 *  pivotProps: PivotTableWidgetProps = {
 *    dataSource: DM.DataSource,
 *    dataOptions: {
 *      rows: [
 *        { column: DM.Category.Category, includeSubTotals: true },
 *        { column: DM.Commerce.AgeRange, includeSubTotals: true },
 *        DM.Commerce.Condition,
 *      ],
 *      columns: [{ column: DM.Commerce.Gender, includeSubTotals: true }],
 *      values: [
 *        measureFactory.sum(DM.Commerce.Cost, 'Total Cost'),
 *        {
 *          column: measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue'),
 *          totalsCalculation: 'sum',
 *          dataBars: true,
 *        },
 *      ],
 *      grandTotals: { rows: true, columns: true },
 *    },
 *    filters: [filterFactory.members(DM.Commerce.Gender, ['Female', 'Male'])],
 *    styleOptions: { width: 1400, height: 600, rowsPerPage: 25 },
 *    title: 'Pivot Table Widget',
 *    description: 'Pivot Table Widget Description',
 *  };
 * }
 * ```
 * <img src="media://angular-pivot-table-widget-example.png" width="800px" />
 * @group Dashboards
 * @public
 */
@Component({
  standalone: false,
  selector: 'csdk-pivot-table-widget',
  template,
  styles,
})
export class PivotTableWidgetComponent implements AfterViewInit, OnChanges, OnDestroy {
  /** @internal */
  @ViewChild(rootId)
  preactRef!: ElementRef<HTMLDivElement>;

  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.dataSource}
   *
   * @category Data
   */
  @Input()
  dataSource: PivotTableWidgetProps['dataSource'];

  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.dataOptions}
   *
   * @category Data
   */
  @Input()
  dataOptions!: PivotTableWidgetProps['dataOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.filters}
   *
   * @category Data
   */
  @Input()
  filters: PivotTableWidgetProps['filters'];

  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.highlights}
   *
   * @category Data
   */
  @Input()
  highlights: PivotTableWidgetProps['highlights'];

  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.styleOptions}
   *
   * @category Representation
   */
  @Input()
  styleOptions: PivotTableWidgetProps['styleOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.config}
   *
   * @category Widget
   */
  @Input()
  config: PivotTableWidgetProps['config'];

  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.id}
   *
   * @category Widget
   */
  @Input()
  id: PivotTableWidgetProps['id'];

  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.drilldownOptions}
   *
   * @category Widget
   */
  @Input()
  drilldownOptions: PivotTableWidgetProps['drilldownOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.title}
   *
   * @category Widget
   */
  @Input()
  title: PivotTableWidgetProps['title'];

  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.title}
   *
   * @category Widget
   */
  @Input()
  description: PivotTableWidgetProps['description'];

  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.onDataPointClick}
   *
   * @category Callbacks
   */
  @Output()
  dataPointClick = new EventEmitter<PivotTableDataPointEvent>();

  /**
   * {@inheritDoc @sisense/sdk-ui!PivotTableWidgetProps.onDataPointContextMenu}
   *
   * @category Callbacks
   */
  @Output()
  dataPointContextMenu = new EventEmitter<PivotTableDataPointEvent>();

  private componentAdapter: ComponentAdapter<typeof PivotTableWidgetPreact>;

  constructor(
    private sisenseContextService: SisenseContextService,
    private themeService: ThemeService,
  ) {
    this.componentAdapter = new ComponentAdapter(PivotTableWidgetPreact, [
      createPluginContextConnector(this.sisenseContextService),
      createSisenseContextConnector(this.sisenseContextService),
      createThemeContextConnector(this.themeService),
    ]);
  }

  /** @internal */
  ngAfterViewInit() {
    this.componentAdapter.render(this.preactRef.nativeElement, this.getPreactComponentProps());
  }

  /** @internal */
  ngOnChanges() {
    if (this.preactRef) {
      this.componentAdapter.render(this.preactRef.nativeElement, this.getPreactComponentProps());
    }
  }

  private getPreactComponentProps(): PivotTableWidgetPropsPreact {
    return {
      dataSource: this.dataSource,
      dataOptions: this.dataOptions,
      filters: this.filters,
      highlights: this.highlights,
      styleOptions: this.styleOptions,
      config: this.config,
      id: this.id,
      drilldownOptions: this.drilldownOptions,
      title: this.title,
      description: this.description,
      onDataPointClick: (
        ...[point, nativeEvent]: Arguments<PivotTableWidgetPropsPreact['onDataPointClick']>
      ) => this.dataPointClick.emit({ point, nativeEvent }),
      onDataPointContextMenu: (
        ...[point, nativeEvent]: Arguments<PivotTableWidgetPropsPreact['onDataPointContextMenu']>
      ) => this.dataPointContextMenu.emit({ point, nativeEvent }),
    };
  }

  /** @internal */
  ngOnDestroy() {
    this.componentAdapter.destroy();
  }
}
