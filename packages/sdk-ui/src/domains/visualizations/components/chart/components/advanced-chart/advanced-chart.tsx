/* eslint-disable react-hooks/exhaustive-deps */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FallbackProps } from 'react-error-boundary';
import { ErrorBoundary } from 'react-error-boundary';

import { FORECAST_PREFIX, isDataSource, TREND_PREFIX } from '@sisense/sdk-data';
import cloneDeep from 'lodash-es/cloneDeep';

import {
  extractForecastMeasures,
  extractTrendMeasures,
} from '@/domains/visualizations/core/chart-options-processor/advanced-chart-options.js';
import { useWidgetErrorsAndWarnings } from '@/domains/widgets/shared/widget-errors-and-warnings-context.js';
import type { CartesianChartDataOptions } from '@/index';
import { TranslatableError } from '@/infra/translation/translatable-error.js';
import { useHasChanged } from '@/shared/hooks/use-has-changed.js';

import type { RegularChartProps } from '../../../../../../props.js';
import '../../chart.css';
import { RegularChart } from '../regular-chart/regular-chart.js';

const SINGLE_ANALYTICS_FUNCTION_ERROR_CODE = 'BE#081586';
const MULTIPLE_ANALYTICS_FUNCTION_ERROR_CODE = 'BE#733473';

/**
 * Normalizes whatever a boundary was handed into an `Error`.
 *
 * A boundary is handed the thrown value as it is, which need not be an `Error` or even an object:
 * a third party may throw a string, and a failing library may throw `undefined`. Everything below
 * this point reads a message off the failure and eventually re-throws it, so every value entering
 * this component from a boundary goes through here first. Without it `undefined.toString()` raises
 * a `TypeError` from a fallback render, which replaces the real failure on its way to the host,
 * and a falsy value re-thrown at the chart's own boundary reads there as "no error at all", which
 * re-renders the children that just failed.
 *
 * @param thrown - Whatever was thrown.
 * @returns The value itself when it is already an `Error`, else an `Error` carrying its text.
 */
const asError = (thrown: unknown): Error => {
  if (thrown instanceof Error) return thrown;
  try {
    return new Error(String(thrown));
  } catch {
    // a value whose own string conversion throws, such as an object with a null prototype
    return new TranslatableError('errors.componentRenderError');
  }
};

type UnretryableFailureReporterProps = {
  /** The failure the retry could not fix. */
  error: Error;
  /** Hands that failure to `AdvancedChart`, which re-throws it. */
  report: (error: Error) => void;
};

/**
 * Reports a failure that the advanced chart's retry could not fix, in place of the chart.
 *
 * The report is made from an effect rather than thrown from the fallback render that returns this
 * element: a fallback whose render throws is never committed, so its boundary's `onError` never
 * runs and the message never reaches the widget errors context behind the header info button.
 * Rendering this instead lets the fallback commit, and `AdvancedChart` then throws the failure
 * from its own body, where no boundary of its own can catch it.
 *
 * @param props - The failure the retry could not fix, whatever was thrown, and the callback that
 * hands it to `AdvancedChart`.
 * @returns Nothing: the chart is already gone, and the chart's own boundary draws what follows.
 */
const UnretryableFailureReporter = (props: UnretryableFailureReporterProps) => {
  const { error, report } = props;
  useEffect(() => report(error), [error, report]);
  return null;
};

/**
 * Renders a cartesian chart that has trend or forecast measures.
 *
 * It adds the trend and forecast measures to the chart's values and renders a regular chart. When
 * that fails, it retries without the trend and forecast measures the error names. If that fails too
 * with a single analytics-function error, it renders a regular chart from the props as given; any
 * other failure is passed to the chart's own error boundary. A change of data
 * options or filters after a failure starts the retries over.
 *
 * @param props - The chart props; `dataSet` must be a data source.
 * @returns The chart wrapped in its retry error boundaries.
 */
export const AdvancedChart = (props: RegularChartProps) => {
  const [refreshCounter, setRefreshCounter] = useState(0);

  /**
   * The failure the retry has already run for and could not fix, normalized by `asError`. It is
   * re-thrown from this component's own body, which neither of the boundaries below wraps, so it
   * reaches the chart's own boundary — as an `Error`, which that boundary can tell from no error.
   */
  const [unretryableFailure, setUnretryableFailure] = useState<Error | null>(null);

  const { setErrors, errors } = useWidgetErrorsAndWarnings();

  const couldDataChange = useHasChanged(props, ['dataOptions', 'filters']);
  const hasMounted = useRef(false);

  useEffect(() => {
    // `useHasChanged` reports a change on the FIRST render, because it has no previous value to
    // compare against. Before this component re-threw, a failure kept the same instance mounted
    // and that first render was the widget's first; now the throw reaches the chart's own
    // boundary, which mounts a fresh `AdvancedChart` while the widget errors context — which
    // lives above it — still holds the failure. Re-keying on that mount would run the query a
    // second time for data that did not change, so the retry is limited to a real change. The
    // stale errors are still cleared, so the header's list belongs to the render on screen.
    if (!hasMounted.current) {
      hasMounted.current = true;
      if (errors.length === 0) return;
      // Drop the messages this mount inherited, and ONLY those. A child boundary's `onError` runs
      // during the commit, before this passive effect, so a failure of this very mount is already
      // in the list by now; replacing the whole list would erase it and leave the header showing
      // no error for a chart that failed. The context keeps its messages unique, so membership
      // identifies them.
      const inherited = errors;
      setErrors((current: string[]) => current.filter((message) => !inherited.includes(message)));
      return;
    }
    if (couldDataChange && errors.length > 0) {
      // retry trend/forecast rendering
      setRefreshCounter(refreshCounter + 1);
      setErrors([]);
      setUnretryableFailure(null);
    }
  }, [props.dataOptions, props.filters]);

  if (!isDataSource(props.dataSet)) throw new TranslatableError('errors.missingDataSource');
  const cartesianDataOptions = cloneDeep(props.dataOptions) as CartesianChartDataOptions;
  const trendMeasures = extractTrendMeasures(cartesianDataOptions);
  cartesianDataOptions.value.push(...trendMeasures);

  // add forecast measure for any measure with forecast option
  const measureWithForecast = extractForecastMeasures(cartesianDataOptions);
  cartesianDataOptions.value.push(...measureWithForecast);

  /**
   * Handles errors that occur during the rendering of advanced charts.
   * This function will try to filter out trend/forecast measures that
   * failed validation and re-render the chart with the remaining valid measures.
   *
   * If the chart still fails to render, another error handling will occur.
   *
   * @param error - The error that occurred during rendering.
   * @returns A React element that represents the advanced chart with secondary error boundary.
   */
  const analyticsFunctionsErrorHandler = useCallback(
    ({ error }: FallbackProps) => {
      const failure = asError(error);
      console.debug('Unexpected error occurred when rendering advanced chart:', failure);

      const filteredDataOptions = cloneDeep(cartesianDataOptions);

      const extractedErrors = extractErrorMessages(failure.toString());
      filteredDataOptions.value = filteredDataOptions.value.filter((measure) => {
        const name = 'column' in measure ? measure.column.name : measure.name;
        const isTrendOrForecastMeasure =
          'column' in measure &&
          'type' in measure.column &&
          measure.column.type === 'calculatedmeasure' &&
          [TREND_PREFIX, FORECAST_PREFIX].some((prefix) => name.includes(prefix));
        const isFailedTrendOrForecastMeasure =
          isTrendOrForecastMeasure && extractedErrors.some((error) => error.includes(name));

        return !isFailedTrendOrForecastMeasure;
      });

      return (
        <ErrorBoundary
          key={`errorboundary_${refreshCounter}`}
          fallbackRender={fallbackErrorHandler}
          onError={(err) => {
            const errors = extractErrorMessages(asError(err).toString());
            setErrors((errs: string[]) => {
              return [...new Set([...errs, ...errors])];
            });
          }}
        >
          <RegularChart {...props} dataOptions={filteredDataOptions} />
        </ErrorBoundary>
      );
    },
    [props, errors],
  );

  /**
   * Second fallback error handler for the advanced chart.
   * This function is called when the advanced chart fails to render for the second time,
   * It will try to determine if the error is related to trend/forecast measures.
   *
   * If so, it falls back to rendering a regular chart.
   * This is part of the backward compatibility for the old APIs
   * that do not validate all analytics functions,
   * and instead fail the entire query on the first error.
   *
   * Otherwise the retry has nothing left to try, so the failure is handed to the chart's own
   * boundary: these boundaries exist to retry a failed analytics measure, never to terminate an
   * error. It is reported rather than thrown from here, so that this fallback still commits and
   * this boundary's `onError` records the message in the widget errors context.
   *
   * @param error - The error that occurred during rendering.
   * @returns A React element that represents the fallback chart.
   */
  const fallbackErrorHandler = useCallback(
    ({ error }: FallbackProps) => {
      const failure = asError(error);
      console.debug('Error occurred when rendering fallback chart:', failure);
      // if chart still have analytics function errors, render regular chart
      // might be an old api that fails without validating other analytics functions
      if (failure.toString().includes(SINGLE_ANALYTICS_FUNCTION_ERROR_CODE)) {
        return <RegularChart {...props} />;
      }
      // if it's not trend/forecast and chart rendering still fails,
      // hand the error to the chart's own error boundary
      return <UnretryableFailureReporter error={failure} report={setUnretryableFailure} />;
    },
    [props],
  );

  /**
   * Extracts error messages from the error text.
   * Used specifically for BE#733473 error that provides multiple error messages in a single string.
   * Otherwise it just wraps the error text to an array.
   *
   * @param errorText - The error text to extract messages from.
   * @returns An array of error messages.
   */
  const extractErrorMessages = (errorText: string): string[] => {
    if (errorText.includes(MULTIPLE_ANALYTICS_FUNCTION_ERROR_CODE)) {
      const prefixPattern = /Error: BE#733473 More than 1 Function failed, aggregated failures:\s*/;

      if (prefixPattern.test(errorText)) {
        const stripped = errorText.replace(prefixPattern, '');
        return stripped
          .split(';')
          .map((e) => e.trim())
          .filter(Boolean);
      }
    }

    return [errorText.trim()];
  };

  // a failure neither boundary could retry away belongs to the chart's own boundary. Thrown here,
  // from this component's own body, it is caught by no boundary this component renders. It is
  // thrown after every hook above has run, so the hook order of this render matches the last one.
  if (unretryableFailure) throw unretryableFailure;

  return (
    // this is advanced chart rendering
    <ErrorBoundary
      key={`errorboundary_${refreshCounter}`}
      fallbackRender={analyticsFunctionsErrorHandler}
      onError={(err) => {
        const errors = extractErrorMessages(asError(err).toString());
        setErrors((errs: string[]) => {
          return [...new Set([...errs, ...errors])];
        });
      }}
    >
      <RegularChart {...props} dataOptions={cartesianDataOptions} />
    </ErrorBoundary>
  );
};
