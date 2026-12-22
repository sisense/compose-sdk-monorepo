import type { AfterViewInit, ElementRef, OnChanges, OnDestroy } from '@angular/core';
import { Component, inject, Input, ViewChild } from '@angular/core';
import {
  type DashboardConfig as DashboardConfigPreact,
  type DashboardFiltersPanelConfig,
  type DashboardHeaderItemComponentProps,
  type DashboardHeaderItemPosition,
  type DashboardHeaderItemSize,
  type DashboardHeaderTarget,
  DashboardHeaderTargets,
  Dashboard as DashboardPreact,
  type DashboardProps as DashboardPropsPreact,
} from '@sisense/sdk-ui-preact';
import { ComponentAdapter } from '@sisense/sdk-ui-preact/internal';

import {
  createCustomWidgetsContextConnector,
  createPluginContextConnector,
  createSisenseContextConnector,
  createThemeContextConnector,
  rootId,
  styles,
  template,
} from '../../component-wrapper-helpers';
import { toPreactDashboardProps } from '../../helpers/dashboard-props-preact-translator';
import { ComponentTranslator } from '../../services/component-translator.service';
import { CustomWidgetsService } from '../../services/custom-widgets.service';
import { SisenseContextService } from '../../services/sisense-context.service';
import { ThemeService } from '../../services/theme.service';
import type { WidgetProps } from '../widgets/widget.component';
import { type DashboardHeaderConfig } from './dashboard-header-config';

// Re-exports related types
export { DashboardHeaderTargets };
export type {
  DashboardFiltersPanelConfig,
  DashboardHeaderItemComponentProps,
  DashboardHeaderItemPosition,
  DashboardHeaderItemSize,
  DashboardHeaderTarget,
};
export type {
  DashboardHeaderConfig,
  DashboardHeaderItem,
  DashboardHeaderItemComponent,
  DashboardHeaderItemsTransform,
  DashboardResolvedHeaderItem,
} from './dashboard-header-config';

/**
 * Configuration for the {@link DashboardComponent}.
 *
 * @public
 */
export interface DashboardConfig extends Omit<DashboardConfigPreact, 'header'> {
  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardConfig.header}
   */
  header?: DashboardHeaderConfig;
}

/**
 * Props of the {@link DashboardComponent}.
 *
 * @public
 */
export interface DashboardProps extends Omit<DashboardPropsPreact, 'widgets' | 'config'> {
  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardProps.widgets}
   */
  widgets: WidgetProps[];
  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardProps.config}
   */
  config?: DashboardConfig;
}

/**
 * An Angular component used for easily rendering a dashboard created in Sisense Fusion.
 *
 * **Note:** Dashboard and Widget extensions based on JS scripts and add-ons in Fusion – for example, Blox and Jump To Dashboard – are not supported.
 *
 * @example
 * ```html
 * <csdk-dashboard
 *  *ngIf="dashboard"
 *  [config]="dashboard.config"
 *  [defaultDataSource]="dashboard.defaultDataSource"
 *  [filters]="dashboard.filters"
 *  [layoutOptions]="dashboard.layoutOptions"
 *  [styleOptions]="dashboard.styleOptions"
 *  [title]="dashboard.title"
 *  [widgets]="dashboard.widgets"
 *  [widgetsOptions]="dashboard.widgetsOptions"
 * />
 * ```
 *
 * ```ts
 * import { Component } from '@angular/core';
 * import {
 *   type DashboardProps,
 *   DashboardService,
 *   dashboardModelTranslator,
 * } from '@sisense/sdk-ui-angular';
 *
 * @Component({
 *  selector: 'app-dashboard',
 *  templateUrl: './dashboard.component.html',
 *  styleUrls: ['./dashboard.component.scss'],
 * })
 * export class DashboardComponent {
 *
 *  dashboard: DashboardProps | null = null;
 *
 *  constructor(private dashboardService: DashboardService) {}
 *
 *  async ngOnInit(): Promise<void> {
 *    const dashboardModel = await this.dashboardService.getDashboardModel('your-dashboard-oid', { includeWidgets: true, includeFilters: true });
 *    this.dashboard = dashboardModelTranslator.toDashboardProps(dashboardModel);
 *  }
 * ```
 *
 * To learn more about this and related dashboard components,
 * see [Embedded Dashboards](/guides/sdk/guides/dashboards/index.html).
 * @group Dashboards
 * @public
 */
@Component({
  standalone: false,
  selector: 'csdk-dashboard',
  template,
  styles,
})
export class DashboardComponent implements AfterViewInit, OnChanges, OnDestroy {
  /**
   * @internal
   */
  @ViewChild(rootId)
  preactRef!: ElementRef<HTMLDivElement>;

  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardProps.title}
   */
  @Input()
  title: DashboardProps['title'];

  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardProps.layoutOptions}
   */
  @Input()
  layoutOptions: DashboardProps['layoutOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardProps.config}
   */
  @Input()
  config: DashboardProps['config'];

  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardProps.widgets}
   */
  @Input()
  widgets!: DashboardProps['widgets'];

  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardProps.filters}
   */
  @Input()
  filters: DashboardProps['filters'];

  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardProps.defaultDataSource}
   */
  @Input()
  defaultDataSource: DashboardProps['defaultDataSource'];

  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardProps.widgetsOptions}
   */
  @Input()
  widgetsOptions: DashboardProps['widgetsOptions'];

  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardProps.styleOptions}
   */
  @Input()
  styleOptions: DashboardProps['styleOptions'];

  /**
   * Custom widgets service.
   *
   * @internal
   */
  public readonly customWidgetsService: CustomWidgetsService = inject(CustomWidgetsService);

  /**
   * Translator between Angular and preact components.
   *
   * @internal
   */
  private readonly componentTranslator: ComponentTranslator = inject(ComponentTranslator);

  private componentAdapter: ComponentAdapter<typeof DashboardPreact>;

  /**
   * Constructor for the `Dashboard` component.
   *
   * @param sisenseContextService - Sisense context service.
   * @param themeService - Theme service.
   */
  constructor(
    /**
     * Sisense context service.
     *
     * @category Constructor
     */
    public sisenseContextService: SisenseContextService,
    /**
     * Theme service.
     *
     * @category Constructor
     */
    public themeService: ThemeService,
  ) {
    this.componentAdapter = new ComponentAdapter(DashboardPreact, [
      createPluginContextConnector(this.sisenseContextService),
      createCustomWidgetsContextConnector(this.customWidgetsService),
      createSisenseContextConnector(this.sisenseContextService),
      createThemeContextConnector(this.themeService),
    ]);
  }

  /**
   * @internal
   */
  ngAfterViewInit() {
    this.componentAdapter.render(this.preactRef.nativeElement, this.getPreactComponentProps());
  }

  /**
   * @internal
   */
  ngOnChanges() {
    if (this.preactRef) {
      this.componentAdapter.render(this.preactRef.nativeElement, this.getPreactComponentProps());
    }
  }

  private getPreactComponentProps(): DashboardPropsPreact {
    return toPreactDashboardProps(
      {
        title: this.title,
        layoutOptions: this.layoutOptions,
        config: this.config,
        widgets: this.widgets,
        filters: this.filters,
        defaultDataSource: this.defaultDataSource,
        widgetsOptions: this.widgetsOptions,
        styleOptions: this.styleOptions,
      },
      // the props are about to be rendered, so the header item components are converted too
      this.componentTranslator,
    );
  }

  /**
   * @internal
   */
  ngOnDestroy() {
    this.componentAdapter.destroy();
  }
}
