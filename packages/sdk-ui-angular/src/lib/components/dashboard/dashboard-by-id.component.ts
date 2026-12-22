import type { AfterViewInit, ElementRef, OnChanges, OnDestroy } from '@angular/core';
import { Component, inject, Input, ViewChild } from '@angular/core';
import {
  type DashboardByIdConfig as DashboardByIdConfigPreact,
  DashboardById as DashboardByIdPreact,
  type DashboardByIdProps as DashboardByIdPropsPreact,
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
import { toPreactDashboardByIdProps } from '../../helpers/dashboard-props-preact-translator';
import { ComponentTranslator } from '../../services/component-translator.service';
import { CustomWidgetsService } from '../../services/custom-widgets.service';
import { SisenseContextService } from '../../services/sisense-context.service';
import { ThemeService } from '../../services/theme.service';
import { type DashboardHeaderConfig } from './dashboard-header-config';

/**
 * Configuration for the {@link DashboardByIdComponent}.
 *
 * @public
 */
export interface DashboardByIdConfig extends Omit<DashboardByIdConfigPreact, 'header'> {
  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardConfig.header}
   */
  header?: DashboardHeaderConfig;
}

/**
 * Props of the {@link DashboardByIdComponent}.
 *
 * @public
 */
export interface DashboardByIdProps extends Omit<DashboardByIdPropsPreact, 'config'> {
  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardByIdProps.config}
   */
  config?: DashboardByIdConfig;
}

/**
 * An Angular component used for easily rendering a dashboard by its ID created in a Sisense Fusion instance.
 *
 * **Note:** Dashboard and Widget extensions based on JS scripts and add-ons in Fusion – for example, Blox and Jump To Dashboard – are not supported.
 *
 * @example
 * ```ts
 * import { Component } from '@angular/core';
 * @Component({
 *   selector: 'code-example',
 *   template: `
 *     <div style="width: 100vw;">
 *       <csdk-dashboard-by-id *ngIf="dashboardOid" [dashboardOid]="dashboardOid" />
 *     </div>
 *   `,
 *  })
 * export class CodeExampleComponent {
 *   dashboardOid = 'your-dashboard-oid';
 * }
 * ```
 *
 * To learn more about this and related dashboard components,
 * see [Embedded Dashboards](/guides/sdk/guides/dashboards/index.html).
 * @group Fusion Assets
 * @fusionEmbed
 * @public
 */
@Component({
  standalone: false,
  selector: 'csdk-dashboard-by-id',
  template,
  styles,
})
export class DashboardByIdComponent implements AfterViewInit, OnChanges, OnDestroy {
  /**
   * @internal
   */
  @ViewChild(rootId)
  preactRef!: ElementRef<HTMLDivElement>;

  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardByIdProps.dashboardOid}
   */
  @Input()
  dashboardOid!: DashboardByIdProps['dashboardOid'];

  /**
   * {@inheritDoc @sisense/sdk-ui!DashboardByIdProps.config}
   */
  @Input()
  config: DashboardByIdProps['config'];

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

  private componentAdapter: ComponentAdapter<typeof DashboardByIdPreact>;

  /**
   * Constructor for the `DashboardById` component.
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
    this.componentAdapter = new ComponentAdapter(DashboardByIdPreact, [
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

  private getPreactComponentProps(): DashboardByIdPropsPreact {
    return toPreactDashboardByIdProps(
      { dashboardOid: this.dashboardOid, config: this.config },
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
