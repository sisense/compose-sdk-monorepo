import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import type { VisualizationSkeletonVariant } from '@/domains/widgets/widget-metadata/types';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { useThemeContext } from '@/infra/contexts/theme-provider/theme-context';
import { LoadingDotsOverlay } from '@/shared/components/loading-overlay';
import type { LoadingIndicatorPhaseConfig } from '@/types';

import styles from './visualization-loading-indicator.module.scss';

const shapeClass = styles['widget-skeleton__shape'];
const ART = 'widget-skeleton__art';
const CIRCLE = 'widget-skeleton__circle';
const MAP = 'widget-skeleton__map';
const cx = (...names: string[]) => [shapeClass, ...names.map((name) => styles[name])].join(' ');

const shapes = (count: number, className = shapeClass) =>
  Array.from({ length: count }, (_, i) => <span key={i} className={className} />);

const legend = <div className={styles['widget-skeleton__legend']}>{shapes(3)}</div>;
const axis = <span className={cx('widget-skeleton__axis')} />;
const art = <span className={cx(ART)} />;

const LAYOUTS: Record<VisualizationSkeletonVariant, JSX.Element> = {
  kpi: (
    <>
      <span className={cx('widget-skeleton__value')} />
      <span className={cx('widget-skeleton__caption')} />
    </>
  ),
  kpicard: (
    <>
      <span className={cx('widget-skeleton__line')} />
      <span className={cx('widget-skeleton__value')} />
      <span className={cx(ART, 'widget-skeleton__art--stroke')} />
    </>
  ),
  columns: (
    <>
      <div className={styles['widget-skeleton__plot']}>{shapes(7)}</div>
      {axis}
    </>
  ),
  bars: <>{shapes(5)}</>,
  line: (
    <>
      <span className={cx(ART, 'widget-skeleton__art--stroke')} />
      {axis}
    </>
  ),
  area: (
    <>
      {art}
      {axis}
    </>
  ),
  scatter: (
    <>
      {art}
      {axis}
    </>
  ),
  boxplot: (
    <>
      {art}
      {axis}
    </>
  ),
  pie: (
    <>
      <span className={cx(CIRCLE)} />
      {legend}
    </>
  ),
  polar: (
    <>
      <span className={cx(CIRCLE)} />
      {legend}
    </>
  ),
  sunburst: <span className={cx(CIRCLE)} />,
  funnel: art,
  sankey: art,
  treemap: art,
  calendar: art,
  table: (
    <>
      <span className={cx('widget-skeleton__head')} />
      <span className={cx('widget-skeleton__cells')} />
    </>
  ),
  pivot: (
    <>
      <span className={cx('widget-skeleton__head')} />
      <div className={styles['widget-skeleton__row']}>
        <span className={cx('widget-skeleton__rowhead')} />
        <span className={cx('widget-skeleton__cells')} />
      </div>
    </>
  ),
  areamap: <span className={cx(MAP)} />,
  scattermap: (
    <>
      <span className={cx(MAP)} />
      <span className={cx(MAP)} />
    </>
  ),
  narrative: (
    <>
      <span className={cx('widget-skeleton__badge')} />
      <div className={styles['widget-skeleton__lines']}>{shapes(3)}</div>
    </>
  ),
  generic: (
    <>
      <span className={cx('widget-skeleton__block')} />
      <span className={cx('widget-skeleton__line')} />
    </>
  ),
};

/**
 * Which load a loading indicator is for: `'initial'` when the widget has nothing to show yet,
 * `'refresh'` when it reloads the data it shows.
 */
export type LoadingPhase = 'initial' | 'refresh';

const DEFAULT_PHASES: Record<LoadingPhase, Required<LoadingIndicatorPhaseConfig>> = {
  initial: { type: 'skeleton', delay: 0 },
  refresh: { type: 'dots', delay: 500 },
};

/**
 * The app's loading indicator settings for one kind of load, with `appConfig` read straight from
 * the provider on top: it is current while the app is still being created, or recreated after
 * `appConfig` changed, when the app's own settings are missing or stale.
 *
 * @param phase - The kind of load.
 * @returns The loading indicator settings, with their defaults.
 */
export const useLoadingIndicatorConfig = (phase: LoadingPhase) => {
  const { app, loadingIndicatorConfig } = useSisenseContext();
  const appSettingsConfig = app?.settings?.loadingIndicatorConfig;
  const config = { ...appSettingsConfig, ...loadingIndicatorConfig };
  // One level deeper too, so a partial phase from the provider keeps the rest of the app's phase.
  const phaseConfig = { ...appSettingsConfig?.[phase], ...loadingIndicatorConfig?.[phase] };
  return {
    enabled: config.enabled ?? true,
    type: phaseConfig.type ?? DEFAULT_PHASES[phase].type,
    delay: phaseConfig.delay ?? config.delay ?? DEFAULT_PHASES[phase].delay,
  };
};

/** Props of {@link VisualizationLoadingIndicator}. */
export type VisualizationLoadingIndicatorProps = {
  /** The shape to sketch. */
  variant: VisualizationSkeletonVariant;
  /** Which load it is for. Defaults to `'initial'`. */
  phase?: LoadingPhase;
};

/**
 * The loading indicator of a chart, table, narrative or widget, as `loadingIndicatorConfig` sets
 * it for its phase: a skeleton that sketches the visualization, or the loading overlay's dots.
 * Unlike the public `LoadingOverlay`, which always shows dots, it follows the loader type. Keeps
 * the loading overlay's test id, which Sisense dashboards and e2e readiness checks wait on.
 *
 * @param props - Loading indicator props.
 * @returns The loading indicator, or nothing when it is disabled.
 */
export const VisualizationLoadingIndicator = (props: VisualizationLoadingIndicatorProps) => {
  const { variant, phase = 'initial' } = props;
  const { themeSettings } = useThemeContext();
  const { t } = useTranslation();
  const { enabled, delay, type } = useLoadingIndicatorConfig(phase);
  if (!enabled) return null;
  if (type === 'dots') return <LoadingDotsOverlay isVisible delay={delay} />;

  return (
    <div
      className={[styles['widget-skeleton'], styles[`widget-skeleton--${variant}`]].join(' ')}
      style={{
        color: themeSettings.chart.textColor,
        // Opaque on a reload, to hide the chart drawn underneath. Not on a first load: the theme
        // may still be the default one then, and would flash its background on a dark host.
        backgroundColor: phase === 'refresh' ? themeSettings.chart.backgroundColor : undefined,
        animationDelay: `${delay}ms`,
      }}
      role="status"
      aria-busy="true"
      aria-label={t('loadingOverlay.label')}
      data-testid="csdk-loading-overlay"
      data-variant={variant}
    >
      <div className={styles['widget-skeleton__layout']}>{LAYOUTS[variant]}</div>
    </div>
  );
};

/** Props of {@link VisualizationLoadingOverlay}. */
export type VisualizationLoadingOverlayProps = Pick<
  VisualizationLoadingIndicatorProps,
  'variant'
> & {
  /** Whether the visualization is loading. */
  isVisible: boolean;
  /** Whether the visualization already shows data, so the load is a reload. */
  isRefresh: boolean;
  /** The visualization, kept rendered underneath while it reloads. */
  children?: ReactNode;
};

/**
 * Lays the {@link VisualizationLoadingIndicator} over a visualization while it loads: the one
 * `loadingIndicatorConfig` sets for a first load or a reload, as `isRefresh` says.
 *
 * @param props - Overlay props.
 * @returns The visualization with its loading state.
 */
export const VisualizationLoadingOverlay = (props: VisualizationLoadingOverlayProps) => {
  const { variant, isVisible, isRefresh, children } = props;
  const phase: LoadingPhase = isRefresh ? 'refresh' : 'initial';
  const { enabled } = useLoadingIndicatorConfig(phase);

  return (
    // One wrapper for every loader type: a different one would remount the widget underneath
    // when a reload switches the type, losing what it drew (the pivot's table).
    // The `csdk-` class marks the sdk-ui boundary that scoped third-party CSS (Leaflet's map
    // controls) matches as an ancestor, as the loading overlay's wrapper did.
    <div className={`csdk-widget-loading-overlay ${styles['widget-loading-overlay']}`}>
      {enabled && isVisible && (
        <div className={styles['widget-loading-overlay__cover']}>
          <VisualizationLoadingIndicator variant={variant} phase={phase} />
        </div>
      )}
      {children}
    </div>
  );
};
