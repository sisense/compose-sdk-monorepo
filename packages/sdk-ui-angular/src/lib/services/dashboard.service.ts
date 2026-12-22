import { Injectable } from '@angular/core';
import type { Filter, FilterRelations } from '@sisense/sdk-data';
import type { UseComposedDashboardOptions, WidgetsPanelLayout } from '@sisense/sdk-ui-preact';
import {
  type ComposableDashboardProps as ComposableDashboardPropsPreact,
  type DashboardProps as DashboardPropsPreact,
  type GetDashboardModelOptions,
  type GetDashboardModelsOptions,
} from '@sisense/sdk-ui-preact';
import {
  createHookApiFacade,
  getDashboardModel,
  getDashboardModels,
  HookAdapter,
  useComposedDashboardInternal,
} from '@sisense/sdk-ui-preact/internal';
import { BehaviorSubject } from 'rxjs';

import {
  createPluginContextConnector,
  createSisenseContextConnector,
} from '../component-wrapper-helpers';
import { type DashboardModel } from '../components/dashboard/dashboard-model';
import {
  type DashboardConfig,
  type DashboardProps,
} from '../components/dashboard/dashboard.component';
import { type WidgetProps } from '../components/widgets/widget.component';
import { TrackableService } from '../decorators/trackable.decorator';
import {
  toDashboardProps,
  toPreactDashboardProps,
} from '../helpers/dashboard-props-preact-translator';
import { SisenseContextService } from './sisense-context.service';
import { ThemeService } from './theme.service';

/** @public */
export interface ComposableDashboardProps
  extends Omit<ComposableDashboardPropsPreact, 'widgets' | 'config'> {
  widgets: WidgetProps[];
  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardProps.config}
   */
  config?: DashboardConfig;
}

/**
 * Service for working with Sisense Fusion dashboards.
 *
 * **Note:** Dashboard and Widget extensions based on JS scripts and add-ons in Fusion – for example, Blox and Jump To Dashboard – are not supported.
 *
 * @group Fusion Assets
 * @fusionEmbed
 * @public
 */
@Injectable({
  providedIn: 'root',
})
@TrackableService<DashboardService>(['getDashboardModel', 'getDashboardModels'])
export class DashboardService {
  constructor(
    private sisenseContextService: SisenseContextService,
    private themeService: ThemeService,
  ) {}

  /**
   * Retrieves an existing dashboard model from the Sisense instance.
   *
   * @param dashboardOid - Identifier of the dashboard.
   * @param options - Advanced configuration options.
   * @returns Dashboard model.
   */
  async getDashboardModel(
    dashboardOid: string,
    options?: GetDashboardModelOptions,
  ): Promise<DashboardModel> {
    const app = await this.sisenseContextService.getApp();
    const themeSettings = this.themeService.getThemeSettings();
    return getDashboardModel(app.httpClient, dashboardOid, options, themeSettings, app.settings);
  }

  /**
   * Retrieves existing dashboard models from the Sisense instance.
   *
   * @param options - Advanced configuration options.
   * @returns Dashboard models array.
   */
  async getDashboardModels(options?: GetDashboardModelsOptions): Promise<DashboardModel[]> {
    const app = await this.sisenseContextService.getApp();
    const themeSettings = this.themeService.getThemeSettings();
    return getDashboardModels(app.httpClient, options, themeSettings, app.settings);
  }

  /**
   * Composes dashboard or separate dashboard elements into a coordinated dashboard
   * with cross filtering, and change detection.
   *
   * @example
   * An example of using the `createComposedDashboard` to construct a composed dashboard and render it:
   * ```html
   *  <!--Component HTML template in example.component.html-->
   *  <div *ngIf="dashboard$ | async as dashboard">
   *    <csdk-filter-tile
   *      *ngFor="let filter of getDashboardFilters(dashboard); trackBy: trackByIndex"
   *      [filter]="filter"
   *    />
   *    <csdk-widget
   *      *ngFor="let widget of dashboard.widgets; trackBy: trackByIndex"
   *      [id]="widget.id"
   *      [widgetType]="widget.widgetType"
   *      [chartType]="widget.chartType"
   *      [customWidgetType]="widget.customWidgetType"
   *      [dataSource]="widget.dataSource"
   *      [dataOptions]="widget.dataOptions"
   *      [filters]="widget.filters"
   *      [highlights]="widget.highlights"
   *      [styleOptions]="widget.styleOptions"
   *      [drilldownOptions]="widget.drilldownOptions"
   *      [title]="widget.title"
   *      [description]="widget.description"
   *      [beforeMenuOpen]="widget.beforeMenuOpen"
   *      (dataPointClick)="widget.dataPointClick?.($event)"
   *      (dataPointContextMenu)="widget.dataPointContextMenu?.($event)"
   *      (dataPointsSelect)="widget.dataPointsSelect?.($event)"
   *    />
   *  </div>
   * ```
   *
   * ```ts
   *  // Component behavior in example.component.ts
   *  import { Component, OnDestroy } from '@angular/core';
   *  import { BehaviorSubject } from 'rxjs';
   *  import { DashboardService, type DashboardProps } from '@sisense/sdk-ui-angular';
   *
   *  @Component({
   *    selector: 'example',
   *    templateUrl: './example.component.html',
   *    styleUrls: ['./example.component.scss'],
   *  })
   *  export class ExampleComponent implements OnDestroy {
   *    dashboard$: BehaviorSubject<DashboardProps> | undefined;
   *    private composedDashboard: ReturnType<DashboardService['createComposedDashboard']> | undefined;
   *
   *    constructor(private dashboardService: DashboardService) {}
   *
   *    ngOnInit() {
   *      const initialDashboard: DashboardProps = { ... };
   *      this.composedDashboard = this.dashboardService.createComposedDashboard(initialDashboard);
   *      this.dashboard$ = this.composedDashboard.dashboard$;
   *    }
   *
   *    ngOnDestroy() {
   *      this.composedDashboard?.destroy();
   *    }
   *
   *    trackByIndex = (index: number) => index;
   *
   *    getDashboardFilters = ({ filters }: DashboardProps) => Array.isArray(filters) ? filters : [];
   *  }
   * ```
   * @param initialDashboard - Initial dashboard.
   * @param options - Configuration options.
   * @returns Reactive composed dashboard object and API methods for interacting with it.
   * The returned object includes a `destroy()` method that should be called when
   * the dashboard is no longer needed to prevent memory leaks (e.g., in `ngOnDestroy`).
   */
  createComposedDashboard<D extends ComposableDashboardProps | DashboardProps>(
    initialDashboard: D,
    options: UseComposedDashboardOptions = {},
  ): {
    dashboard$: BehaviorSubject<D>;
    setFilters: (filters: Filter[] | FilterRelations) => Promise<void>;
    setWidgetsLayout: (newLayout: WidgetsPanelLayout) => Promise<void>;
    destroy: () => void;
  } {
    const hookAdapter = new HookAdapter(
      useComposedDashboardInternal<ComposableDashboardPropsPreact | DashboardPropsPreact>,
      [
        createPluginContextConnector(this.sisenseContextService),
        createSisenseContextConnector(this.sisenseContextService),
      ],
    );
    const dashboard$ = new BehaviorSubject<D>(initialDashboard);

    hookAdapter.subscribe(({ dashboard }) => {
      dashboard$.next(toDashboardProps(dashboard) as D);
    });

    hookAdapter.run(
      // composable props are a subset of DashboardProps; the config (if any) passes through
      // untranslated here and is adapted by the Dashboard component that eventually renders it
      toPreactDashboardProps(initialDashboard),
      options,
    );

    const setFilters = createHookApiFacade(hookAdapter, 'setFilters', true);
    const setWidgetsLayout = createHookApiFacade(hookAdapter, 'setWidgetsLayout', true);

    const destroy = () => {
      hookAdapter.destroy();
      dashboard$.complete();
    };

    return {
      dashboard$,
      setFilters,
      setWidgetsLayout,
      destroy,
    };
  }
}
