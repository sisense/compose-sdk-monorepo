import { useCallback, useEffect, useMemo, useRef } from 'react';

import debounce from 'lodash-es/debounce';

import type { WidgetDto } from '@/domains/widgets/components/widget-by-id/types';
import { useRestApi, type WidgetDashboardScrollerLocationPatch } from '@/infra/api/rest-api';

const DEBOUNCE_MS = 500;

/**
 * Returns a debounced function that persists the navigator scroller position
 * for the given widget via a PATCH to the dashboard API. A failed save is logged, not thrown, and
 * a pending save is cancelled on unmount.
 *
 * @param dashboardOid - The OID of the dashboard the widget belongs to.
 * @param widgetOid - The OID of the widget whose scroller position is saved.
 * @param currentOptions - The widget's current `options`; the patch sends them back with the new
 *   `previousScrollerLocation`, so the other options are kept.
 * @returns A function that saves the scroller bounds (`min`, `max`), debounced by 500 ms.
 */
export function useScrollerLocationSave(
  dashboardOid: string,
  widgetOid: string,
  currentOptions?: NonNullable<WidgetDto['options']>,
): (min: number, max: number) => void {
  const { restApi } = useRestApi();
  const currentOptionsRef = useRef(currentOptions);

  useEffect(() => {
    currentOptionsRef.current = currentOptions;
  }, [currentOptions]);

  // The options are read through `getCurrentOptions` when the debounced save fires, not when it is
  // called, so the patch carries the options of the latest render.
  const debouncedSave = useMemo(
    () =>
      debounce((min: number, max: number, getCurrentOptions: () => typeof currentOptions) => {
        if (!restApi) return;
        const patch: WidgetDashboardScrollerLocationPatch = {
          options: { ...getCurrentOptions(), previousScrollerLocation: { min, max } },
        };
        void restApi
          .patchWidgetInDashboard(dashboardOid, widgetOid, patch)
          .catch((err: unknown) => {
            console.error('Failed to save navigator scroller position', err);
          });
      }, DEBOUNCE_MS),
    [restApi, dashboardOid, widgetOid],
  );

  useEffect(() => {
    return () => {
      debouncedSave.cancel();
    };
  }, [debouncedSave]);

  return useCallback(
    (min: number, max: number) => debouncedSave(min, max, () => currentOptionsRef.current),
    [debouncedSave],
  );
}
