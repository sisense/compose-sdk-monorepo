import { dashboardModelTranslator as dashboardModelTranslatorPreact } from '@sisense/sdk-ui-preact';

import { type DashboardModel } from '../components/dashboard/dashboard-model';
import { type DashboardProps } from '../components/dashboard/dashboard.component';
import * as fromPreact from '../helpers/dashboard-props-preact-translator';
import type { DashboardService } from '../services/dashboard.service';

/**
 * Translates {@link DashboardModel} to {@link DashboardProps}.
 *
 * @param dashboardModel - The dashboard model to translate, for example one loaded with
 *   {@link DashboardService.getDashboardModel}. Its widgets and filters are carried over only when
 *   the model was loaded with them.
 * @returns The props for the dashboard component, `csdk-dashboard`.
 *
 * @example
 * ```html
 * <csdk-dashboard
 *  *ngIf="dashboard"
 *  [title]="dashboard.title"
 *  [layoutOptions]="dashboard.layoutOptions"
 *  [widgets]="dashboard.widgets"
 *  [filters]="dashboard.filters"
 *  [defaultDataSource]="dashboard.defaultDataSource"
 *  [widgetsOptions]="dashboard.widgetsOptions"
 * />
 * ```
 *
 * ```ts
 * import { Component } from '@angular/core';
 * import {
 *  type DashboardProps,
 *  DashboardService,
 *  dashboardModelTranslator,
 * } from '@sisense/sdk-ui-angular';
 *
 * @Component({
 *  selector: 'app-dashboard',
 *  templateUrl: './dashboard.component.html',
 *  styleUrls: ['./dashboard.component.scss'],
 * })
 * export class DashboardComponent {
 *  dashboard: DashboardProps | null = null;
 *
 *  constructor(private dashboardService: DashboardService) {}
 *
 *  async ngOnInit(): Promise<void> {
 *    const dashboardModel = await this.dashboardService.getDashboardModel('your-dashboard-oid', {
 *      includeWidgets: true,
 *      includeFilters: true,
 *    });
 *    this.dashboard = dashboardModelTranslator.toDashboardProps(dashboardModel);
 *  }
 * }
 * ```
 */
export function toDashboardProps(dashboardModel: DashboardModel): DashboardProps {
  return fromPreact.toDashboardProps(
    dashboardModelTranslatorPreact.toDashboardProps(dashboardModel),
  );
}
