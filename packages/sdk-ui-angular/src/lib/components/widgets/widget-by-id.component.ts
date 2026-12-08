import type { AfterViewInit, ElementRef, OnChanges, OnDestroy } from '@angular/core';
import { Component, Input, ViewChild } from '@angular/core';
import {
  WidgetById as WidgetByIdPreact,
  type WidgetByIdProps as WidgetByIdPropsPreact,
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
import { SisenseContextService } from '../../services/sisense-context.service';
import { ThemeService } from '../../services/theme.service';
import type { BaseChartEventProps, WithoutPreactChartEventProps } from '../../types';
import type { ChartWidgetComponent } from './chart-widget.component';
import { type WidgetConfig } from './widget-config';

/**
 * Props of the {@link WidgetByIdComponent}.
 *
 * @public
 */
export interface WidgetByIdProps
  extends Omit<WithoutPreactChartEventProps<WidgetByIdPropsPreact>, 'config'>,
    BaseChartEventProps {
  /**
   * {@inheritDoc @sisense/sdk-ui!WidgetByIdProps.config}
   *
   * @category Widget
   */
  config?: WidgetConfig;
}

/**
 * The `WidgetById` component, which is a thin wrapper on {@link ChartWidgetComponent},
 * is used to render a widget created in a Sisense Fusion instance.
 *
 * To learn more about using Sisense Fusion Widgets in Compose SDK, see
 * [Sisense Fusion Widgets](https://developer.sisense.com/guides/sdk/guides/charts/guide-fusion-widgets.html).
 *
 * @example
 * ```html
 * <csdk-widget-by-id
 *    [widgetOid]="widgetOid"
 *    [dashboardOid]="dashboardOid"
 *    [includeDashboardFilters]="true"
 * />
 * ```
 * ```ts
 * import { Component } from '@angular/core';
 *
 * @Component({
 *  selector: 'app-widgets',
 *  templateUrl: './widgets.component.html',
 *  styleUrls: ['./widgets.component.scss'],
 * })
 * export class WidgetsComponent {
 *  widgetOid: string = '60f3e3e3e4b0e3e3e4b0e3e3';
 *  dashboardOid: string = '60f3e3e3e4b0e3e3e4b0e3e3';
 * }
 * ```
 * @group Fusion Assets
 * @fusionEmbed
 * @public
 */
@Component({
  standalone: false,
  selector: 'csdk-widget-by-id',
  template,
  styles,
})
export class WidgetByIdComponent implements AfterViewInit, OnChanges, OnDestroy {
  /** @internal */
  @ViewChild(rootId)
  preactRef!: ElementRef<HTMLDivElement>;

  /**
   * {@inheritDoc @sisense/sdk-ui!WidgetByIdProps.widgetOid}
   *
   * @category Widget
   */
  @Input()
  widgetOid!: WidgetByIdProps['widgetOid'];

  /**
   * {@inheritDoc @sisense/sdk-ui!WidgetByIdProps.dashboardOid}
   *
   * @category Widget
   */
  @Input()
  dashboardOid!: WidgetByIdProps['dashboardOid'];

  /**
   * {@inheritDoc @sisense/sdk-ui!WidgetByIdProps.filters}
   *
   * @category Data
   */
  @Input()
  filters: WidgetByIdProps['filters'];

  /**
   * {@inheritDoc @sisense/sdk-ui!WidgetByIdProps.highlights}
   *
   * @category Data
   */
  @Input()
  highlights: WidgetByIdProps['highlights'];

  /**
   * {@inheritDoc @sisense/sdk-ui!WidgetByIdProps.filtersMergeStrategy}
   *
   * @category Data
   */
  @Input()
  filtersMergeStrategy: WidgetByIdProps['filtersMergeStrategy'];

  /**
   * {@inheritDoc @sisense/sdk-ui!WidgetByIdProps.includeDashboardFilters}
   *
   * @category Data
   */
  @Input()
  includeDashboardFilters: WidgetByIdProps['includeDashboardFilters'];

  /**
   * {@inheritDoc @sisense/sdk-ui!WidgetByIdProps.title}
   *
   * @category Widget
   */
  @Input()
  title: WidgetByIdProps['title'];

  /**
   * {@inheritDoc @sisense/sdk-ui!WidgetByIdProps.description}
   *
   * @category Widget
   */
  @Input()
  description: WidgetByIdProps['description'];

  /**
   * {@inheritDoc @sisense/sdk-ui!WidgetByIdProps.styleOptions}
   *
   * @category Widget
   */
  @Input()
  styleOptions: WidgetByIdProps['styleOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!WidgetByIdProps.config}
   *
   * @category Widget
   */
  @Input()
  config: WidgetByIdProps['config'];

  /**
   * {@inheritDoc @sisense/sdk-ui!WidgetByIdProps.highlightSelectionDisabled}
   *
   * @category Widget
   */
  @Input()
  highlightSelectionDisabled: WidgetByIdProps['highlightSelectionDisabled'];

  /** @internal */
  @Input()
  drilldownOptions: WidgetByIdProps['drilldownOptions'];

  /**
   * {@inheritDoc  @sisense/sdk-ui!WidgetByIdProps.onDataReady}
   *
   * @category Callbacks
   */
  @Input()
  dataReady: WidgetByIdProps['dataReady'];

  private componentAdapter: ComponentAdapter<typeof WidgetByIdPreact>;

  constructor(
    private sisenseContextService: SisenseContextService,
    private themeService: ThemeService,
  ) {
    this.componentAdapter = new ComponentAdapter(WidgetByIdPreact, [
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

  /**
   * Collects the current inputs into props for the underlying preact `WidgetById`.
   *
   * @returns The preact props, with the `dataReady` output callback passed as `onDataReady`.
   * @internal
   */
  private getPreactComponentProps(): WidgetByIdPropsPreact {
    return {
      widgetOid: this.widgetOid,
      dashboardOid: this.dashboardOid,
      filters: this.filters,
      highlights: this.highlights,
      filtersMergeStrategy: this.filtersMergeStrategy,
      includeDashboardFilters: this.includeDashboardFilters,
      title: this.title,
      description: this.description,
      styleOptions: this.styleOptions,
      config: this.config,
      highlightSelectionDisabled: this.highlightSelectionDisabled,
      drilldownOptions: this.drilldownOptions,
      onDataReady: this.dataReady?.bind(this),
    };
  }

  /** @internal */
  ngOnDestroy() {
    this.componentAdapter.destroy();
  }
}
