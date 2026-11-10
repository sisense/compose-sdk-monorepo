import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import {
  createDimensionalElementFromJaql,
  type DataSource,
  type DimensionalCalculatedMeasure,
  type FormulaJaql,
  getDataSourceName,
} from '@sisense/sdk-data';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

import { humanizeFormulaJaql, toFormulaRefs } from '../core/shared-formula-jaql';
import type { SharedFormulaDetails } from '../types';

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
  ownerName?: string;
  /** Server id — what makes an entry editable/deletable. */
  oid?: string;
  measure: DimensionalCalculatedMeasure;
}

/**
 * State + management actions returned by {@link useSharedFormulas}.
 */
export interface SharedFormulasState {
  formulas: SharedFormulaItem[];
  isLoading: boolean;
  isError: boolean;
  /** Re-reads the list from the instance. */
  refresh: () => void;
  /** Saves a new shared formula, then refreshes. */
  create: (details: SharedFormulaDetails) => Promise<void>;
  /** Updates an existing shared formula's definition/metadata, then refreshes. */
  update: (oid: string, details: SharedFormulaDetails) => Promise<void>;
  /** Permanently removes a shared formula, then refreshes. */
  remove: (oid: string) => Promise<void>;
}

/** REST collection backing shared formulas on a Sisense instance. */
const FORMULAS_ENDPOINT = 'api/v1/formulas';

/** Why a write was refused: there is no instance to send it to. */
const NO_CONNECTION = 'Shared formulas need a connection to a Sisense instance and a data source.';

/** The user fields the formulas' tooltips need, and all that is asked for. */
const OWNER_FIELDS = 'firstName,lastName,userName';

interface OwnerFields {
  firstName?: string;
  lastName?: string;
  userName?: string;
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
 * How a user reads in a tooltip: their full name, or their user name when they have none.
 *
 * @param user - The user's name fields.
 * @returns The display name; empty when the user has no name at all.
 */
const displayName = (user: OwnerFields): string =>
  [user.firstName, user.lastName].filter(Boolean).join(' ') || user.userName || '';

/**
 * Lists and manages the shared (reusable) formulas configured on the connected Sisense instance for
 * a data source, converting each to a calculated measure. Reads the same `api/v1/formulas` endpoint
 * as the `useGetSharedFormula` hook but returns the full list, plus create / update / delete so the
 * editor can manage them.
 *
 * Writes need a `buildContext` that turns the saved details (and the measure they carry) into the
 * formula's JAQL context, since a shared formula is stored with its own context.
 *
 * @param dataSource - The data source whose shared formulas are listed; nothing loads without one.
 * @param buildContext - Builds a formula's JAQL context from the details being saved; without it a
 *   formula is saved with an empty context.
 * @returns The list with its loading and error flags, plus `refresh`, `create`, `update` and
 *   `remove`.
 * @sisenseInternal
 */
export function useSharedFormulas(
  dataSource: DataSource | undefined,
  buildContext?: (details: SharedFormulaDetails) => Record<string, unknown>,
): SharedFormulasState {
  const { app } = useSisenseContext();
  const [state, setState] = useState({
    formulas: [] as SharedFormulaItem[],
    isLoading: !!app && !!dataSource,
    isError: false,
  });
  const [reloadToken, setReloadToken] = useState(0);

  // A new request starts loading. That happens here, during render, rather than at the top of the
  // effect that loads the list: React's "adjust state when a prop changes" pattern. Another instance
  // or data source starts from an empty list; a refresh keeps the current one until the new one
  // arrives, so a save or a delete does not empty the panel on its way.
  const [requested, setRequested] = useState({ app, dataSource, reloadToken });
  if (
    requested.app !== app ||
    requested.dataSource !== dataSource ||
    requested.reloadToken !== reloadToken
  ) {
    const sameSource = requested.app === app && requested.dataSource === dataSource;
    setRequested({ app, dataSource, reloadToken });
    if (app && dataSource) {
      setState((prev) => ({
        formulas: sameSource ? prev.formulas : [],
        isLoading: true,
        isError: false,
      }));
    }
  }

  // Read when a write runs, so `create` / `update` stay stable yet use the latest callback.
  // Written after each commit, never during render, so it is current before any write can run.
  const buildContextRef = useRef(buildContext);
  useLayoutEffect(() => {
    buildContextRef.current = buildContext;
  });

  // Owners' display names by user id, kept across refreshes: the list names owners by id only.
  const ownerNames = useRef(new Map<string, string>());

  useEffect(() => {
    if (!app || !dataSource) return;
    let cancelled = false;

    const toItems = (
      raw: (FormulaJaql & {
        oid?: string;
        description?: string;
        aiContext?: string;
        lastUpdated?: string;
        created?: string;
        owner?: string;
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
              ownerName: formulaJaql.owner ? ownerNames.current.get(formulaJaql.owner) : undefined,
              oid: formulaJaql.oid,
              measure,
            };
          } catch {
            return null;
          }
        })
        .filter((item): item is SharedFormulaItem => item !== null);

    // Each owner the list names but no earlier load resolved, read once. A user who may not read
    // other users gets no name back, and the tooltips then leave the owner out.
    const resolveOwners = (ids: string[]) =>
      Promise.all(
        ids.map((id) =>
          app.httpClient
            .get<OwnerFields>(
              `api/v1/users/${encodeURIComponent(id)}?fields=${OWNER_FIELDS}`,
              undefined,
              { skipTrackingParam: true },
            )
            .then(
              (user) => ownerNames.current.set(id, displayName(user ?? {})),
              () => ownerNames.current.set(id, ''),
            ),
        ),
      );

    const load = async () => {
      const raw = await app.httpClient.get<Parameters<typeof toItems>[0]>(
        `${FORMULAS_ENDPOINT}?datasource=${encodeURIComponent(
          getDataSourceName(dataSource),
        )}&flat=true`,
        undefined,
        { skipTrackingParam: true },
      );
      if (cancelled) return;
      const list = raw ?? [];
      setState({ formulas: toItems(list), isLoading: false, isError: false });
      const unknownOwners = [
        ...new Set(list.map((formula) => formula.owner).filter((id): id is string => !!id)),
      ].filter((id) => !ownerNames.current.has(id));
      if (unknownOwners.length === 0) return;
      // The list shows at once; the owners' names follow it.
      await resolveOwners(unknownOwners);
      if (!cancelled) setState({ formulas: toItems(list), isLoading: false, isError: false });
    };
    load().catch(() => {
      if (!cancelled) setState({ formulas: [], isLoading: false, isError: true });
    });

    return () => {
      cancelled = true;
    };
  }, [app, dataSource, reloadToken]);

  const refresh = useCallback(() => setReloadToken((token) => token + 1), []);

  const create = useCallback(
    async (details: SharedFormulaDetails) => {
      // Rejected rather than skipped: a silent return reads as a successful save.
      if (!app || !dataSource) throw new Error(NO_CONNECTION);
      const context = buildContextRef.current?.(details) ?? {};
      await app.httpClient.post(FORMULAS_ENDPOINT, toPayload(details, context, dataSource));
      refresh();
    },
    [app, dataSource, refresh],
  );

  const update = useCallback(
    async (oid: string, details: SharedFormulaDetails) => {
      if (!app) throw new Error(NO_CONNECTION);
      const context = buildContextRef.current?.(details) ?? {};
      await app.httpClient.patch(
        `${FORMULAS_ENDPOINT}/${encodeURIComponent(oid)}?flat=true`,
        toPayload(details, context),
      );
      refresh();
    },
    [app, refresh],
  );

  const remove = useCallback(
    async (oid: string) => {
      if (!app) throw new Error(NO_CONNECTION);
      await app.httpClient.delete(`${FORMULAS_ENDPOINT}/${encodeURIComponent(oid)}`);
      refresh();
    },
    [app, refresh],
  );

  return useMemo(
    () => ({ ...state, refresh, create, update, remove }),
    [state, refresh, create, update, remove],
  );
}
