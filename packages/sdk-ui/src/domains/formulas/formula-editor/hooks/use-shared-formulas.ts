import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import {
  createDimensionalElementFromJaql,
  type DataSource,
  type DimensionalCalculatedMeasure,
  type FormulaJaql,
  getDataSourceName,
} from '@sisense/sdk-data';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import { humanizeFormulaJaql, toFormulaRefs } from '../core/shared-formula-jaql';
import type { SharedFormula, SharedFormulaCreateDetails, SharedFormulaDetails } from '../types';
import { useSharedFormulasEnabled } from './use-shared-formulas-enabled';

/**
 * A shared/reusable formula loaded from a Sisense instance.
 * @sisenseInternal
 */
export interface SharedFormulaItem {
  name: string;
  expression: string;
  description?: string;
  aiContext?: string;
  lastUpdated?: string;
  /** Server id — what makes an entry editable/deletable. */
  oid?: string;
  /** What the instance stores it as; see `SharedFormula.kind`. */
  kind?: SharedFormula['kind'];
  measure: DimensionalCalculatedMeasure;
}

/**
 * State + management actions returned by {@link useSharedFormulas}.
 */
export interface SharedFormulasState {
  /**
   * Whether the connected instance has shared formulas on. Off, the list stays empty, nothing is
   * requested, and `create`, `update` and `remove` are refused.
   */
  enabled: boolean;
  formulas: SharedFormulaItem[];
  isLoading: boolean;
  isError: boolean;
  /** Re-reads the list from the instance. */
  refresh: () => void;
  /**
   * Saves a new shared formula, then refreshes. Details from `SharedFormulaCreateDialog` are saved
   * on the data source and as the type they carry, so the hook can be its `onCreate`. The refresh
   * reads the hook's own data source, so a formula saved on another one shows in that one's list,
   * not in this one. Resolves with the new formula's server id, as the instance answers it: the
   * editor's `onSaveSharedFormula` then has the formula it was saved from use it.
   */
  create: (
    details: SharedFormulaDetails | SharedFormulaCreateDetails,
  ) => Promise<Pick<SharedFormula, 'oid'> | undefined>;
  /**
   * Updates an existing shared formula, then refreshes: its definition and details when `details`
   * carry a measure, only its name, description and AI context when they do not.
   */
  update: (oid: string, details: SharedFormulaDetails) => Promise<void>;
  /** Permanently removes a shared formula, then refreshes. */
  remove: (oid: string) => Promise<void>;
}

/** REST collection backing shared formulas on a Sisense instance. */
const FORMULAS_ENDPOINT = 'api/v1/formulas';

/** Why a write was refused: there is no instance to send it to. The editor shows the message. */
const NO_CONNECTION = 'formulaEditor.sharedFormulas.errors.noConnection';

/** Why a write was refused: the instance has shared formulas off. */
const SHARED_FORMULAS_OFF = 'formulaEditor.sharedFormulas.errors.turnedOff';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * The JAQL context the details' measure carries: each token's element as JAQL, a shared formula among
 * them with its `oid`, which `toFormulaRefs` turns into a reference. The context a formula is saved
 * with when the host builds none.
 *
 * @param details - The details being saved.
 * @returns The context, keyed by bracketed token; empty without a measure.
 */
function measureContext(details: SharedFormulaDetails): Record<string, unknown> {
  const result: unknown = details.measure?.jaql();
  const jaql = isRecord(result) ? result.jaql : undefined;
  return isRecord(jaql) && isRecord(jaql.context) ? jaql.context : {};
}

/**
 * Serializes the dialog's details into the instance's shared-formula shape.
 *
 * `dataSource` is passed on CREATE only: it scopes the new formula to the cube it was authored
 * against. An update must NOT resend it — the formula is already scoped, and the API rejects the
 * field outright ("property datasourceTitle should not exist", 400).
 *
 * @param details - The name, expression, description and AI context entered in the dialog.
 * @param context - The formula's JAQL context, keyed by bracketed token.
 * @param dataSource - The data source to scope a new formula to; omit it for an update.
 * @returns The request body for the shared-formula endpoint.
 */
function toPayload(
  details: SharedFormulaDetails,
  context: Record<string, unknown>,
  dataSource?: DataSource,
) {
  return {
    title: details.name,
    // The text the context is built from: the measure's expression names each token filter its
    // context holds, as a measured value. The text the user typed names none, and the instance
    // rejects a context that holds entries its formula does not name.
    formula: details.measure?.expression ?? details.expression,
    context: toFormulaRefs(context),
    description: details.description ?? '',
    aiContext: details.aiContext ?? '',
    ...(dataSource ? { datasourceTitle: getDataSourceName(dataSource) } : {}),
  };
}

/**
 * The request body that changes only a shared formula's name, description and AI context. Its
 * definition and context are left out, so the stored formula keeps the shared formulas it refers to
 * — the list reads them back expanded, and resending that would store copies in their place.
 *
 * @param details - The name, description and AI context entered in Edit details.
 * @returns The request body for the shared-formula endpoint.
 */
const toDetailsPayload = (details: SharedFormulaDetails) => ({
  title: details.name,
  description: details.description ?? '',
  aiContext: details.aiContext ?? '',
});

/**
 * Lists and manages the shared (reusable) formulas configured on the connected Sisense instance for
 * a data source, converting each to a calculated measure. Reads the same `api/v1/formulas` endpoint
 * as the `useGetSharedFormula` hook but returns the full list, plus create / update / delete so the
 * editor can manage them.
 *
 * A shared formula is stored with its own JAQL context: the one `buildContext` builds from the saved
 * details, or else the one the measure they carry has.
 *
 * @param dataSource - The data source whose shared formulas are listed; nothing loads without one.
 * @param buildContext - Builds a formula's JAQL context from the details being saved; without it the
 *   context is the one the details' measure carries.
 * @returns Whether shared formulas are on (`enabled`), the list with its loading and error flags,
 *   plus `refresh`, `create`, `update` and `remove`.
 * @sisenseInternal
 */
export function useSharedFormulas(
  dataSource: DataSource | undefined,
  buildContext?: (details: SharedFormulaDetails) => Record<string, unknown>,
): SharedFormulasState {
  const { app } = useSisenseContext();
  const enabled = useSharedFormulasEnabled() === true;
  // With shared formulas off there is nothing to list: as with no data source, nothing loads.
  const source = enabled ? dataSource : undefined;
  const [state, setState] = useState({
    formulas: [] as SharedFormulaItem[],
    isLoading: !!app && !!source,
    isError: false,
  });
  const [reloadToken, setReloadToken] = useState(0);

  // A new request starts loading. That happens here, during render, rather than at the top of the
  // effect that loads the list: React's "adjust state when a prop changes" pattern. Another instance
  // or data source starts from an empty list; a refresh keeps the current one until the new one
  // arrives, so a save or a delete does not empty the panel on its way.
  const [requested, setRequested] = useState({ app, dataSource: source, reloadToken });
  if (
    requested.app !== app ||
    requested.dataSource !== source ||
    requested.reloadToken !== reloadToken
  ) {
    const sameSource = requested.app === app && requested.dataSource === source;
    setRequested({ app, dataSource: source, reloadToken });
    if (app && source) {
      setState((prev) => ({
        formulas: sameSource ? prev.formulas : [],
        isLoading: true,
        isError: false,
      }));
    } else {
      // Nothing to list — no app, no data source, or shared formulas off: no list from before stays.
      setState({ formulas: [], isLoading: false, isError: false });
    }
  }

  // Read when a write runs, so `create` / `update` stay stable yet use the latest callback.
  // Written after each commit, never during render, so it is current before any write can run.
  const buildContextRef = useRef(buildContext);
  useLayoutEffect(() => {
    buildContextRef.current = buildContext;
  });

  useEffect(() => {
    if (!app || !source) return;
    let cancelled = false;

    const toItems = (
      raw: (FormulaJaql & {
        oid?: string;
        description?: string;
        aiContext?: string;
        lastUpdated?: string;
        created?: string;
        kind?: SharedFormula['kind'];
      })[],
    ) =>
      raw
        .map((formulaJaql): SharedFormulaItem | null => {
          try {
            // The instance stores the context under keys of its own; read them as names.
            const measure = createDimensionalElementFromJaql(
              humanizeFormulaJaql(formulaJaql),
            ) as DimensionalCalculatedMeasure;
            return {
              name: measure.name || formulaJaql.title || '',
              expression: measure.expression,
              description: formulaJaql.description,
              aiContext: formulaJaql.aiContext,
              lastUpdated: formulaJaql.lastUpdated ?? formulaJaql.created,
              oid: formulaJaql.oid,
              kind: formulaJaql.kind,
              measure,
            };
          } catch {
            return null;
          }
        })
        .filter((item): item is SharedFormulaItem => item !== null);

    const load = async () => {
      const raw = await app.httpClient.get<Parameters<typeof toItems>[0]>(
        `${FORMULAS_ENDPOINT}?datasource=${encodeURIComponent(
          getDataSourceName(source),
        )}&flat=true`,
        undefined,
        { skipTrackingParam: true },
      );
      if (cancelled) return;
      setState({ formulas: toItems(raw ?? []), isLoading: false, isError: false });
    };
    load().catch(() => {
      if (!cancelled) setState({ formulas: [], isLoading: false, isError: true });
    });

    return () => {
      cancelled = true;
    };
  }, [app, source, reloadToken]);

  const refresh = useCallback(() => setReloadToken((token) => token + 1), []);

  const create = useCallback(
    async (details: SharedFormulaDetails | SharedFormulaCreateDetails) => {
      // Create formula's pick; the editor's own save goes to the hook's data source.
      const picked = 'dataSource' in details ? details : undefined;
      const target = picked?.dataSource ?? dataSource;
      // Rejected rather than skipped: a silent return reads as a successful save.
      if (!enabled) throw new Error(i18nextInstance.t(SHARED_FORMULAS_OFF));
      if (!app || !target) throw new Error(i18nextInstance.t(NO_CONNECTION));
      const context = buildContextRef.current?.(details) ?? measureContext(details);
      const created = await app.httpClient.post<{ oid?: string }>(FORMULAS_ENDPOINT, {
        ...toPayload(details, context, target),
        // The instance stores a formula as a measure unless told otherwise. Only on create: an
        // update keeps the kind stored, which may also be `dimension`.
        ...(details.outputType === 'calculatedDimension' ? { type: 'calculated_dimension' } : {}),
      });
      refresh();
      // The id only: the answer keeps the shared formulas the new one uses as bare references.
      return created?.oid ? { oid: created.oid } : undefined;
    },
    [app, dataSource, enabled, refresh],
  );

  const update = useCallback(
    async (oid: string, details: SharedFormulaDetails) => {
      if (!enabled) throw new Error(i18nextInstance.t(SHARED_FORMULAS_OFF));
      if (!app) throw new Error(i18nextInstance.t(NO_CONNECTION));
      // Without a measure only the details change; the definition is left as it is stored.
      const body = details.measure
        ? toPayload(details, buildContextRef.current?.(details) ?? measureContext(details))
        : toDetailsPayload(details);
      await app.httpClient.patch(`${FORMULAS_ENDPOINT}/${encodeURIComponent(oid)}?flat=true`, body);
      refresh();
    },
    [app, enabled, refresh],
  );

  const remove = useCallback(
    async (oid: string) => {
      if (!enabled) throw new Error(i18nextInstance.t(SHARED_FORMULAS_OFF));
      if (!app) throw new Error(i18nextInstance.t(NO_CONNECTION));
      await app.httpClient.delete(`${FORMULAS_ENDPOINT}/${encodeURIComponent(oid)}`);
      refresh();
    },
    [app, enabled, refresh],
  );

  return useMemo(
    () => ({ ...state, enabled, refresh, create, update, remove }),
    [state, enabled, refresh, create, update, remove],
  );
}
