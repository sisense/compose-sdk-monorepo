import type { FormulaContext } from '@sisense/sdk-data';

import { dashboardWithSharedFormulas } from '@/domains/dashboarding/dashboard-model/__mocks__/dashboard-with-shared-formulas';

import type { Panel, SharedFormulaDto, WidgetDto } from '../types.js';

/*
 * Shared-formula cases seen on a real Fusion instance, reduced to what loading needs. Fusion saves
 * a shared formula used in a widget formula as `{ formulaRef: <oid> }` in the formula's context.
 */

export const CLOSED_CASES_FORMULA_OID = '7aafea05-3ecc-4027-b9dc-331707a6a338';
/** A shared formula that was deleted: the formulas API answers 404 for it. */
export const DELETED_FORMULA_OID = '6cdfa9b2-e9c0-4155-97c1-4c4e975acf30';

export const closedCasesFormula: SharedFormulaDto = {
  oid: CLOSED_CASES_FORMULA_OID,
  title: 'Closed Cases',
  type: 'measure',
  formula: '([B59BE-895],[BBCCF-C47])',
  context: {
    '[B59BE-895]': {
      table: 'Cases',
      column: 'CaseId',
      dim: '[Cases.CaseId]',
      datatype: 'text',
      agg: 'count',
      title: '# of unique CaseId',
    },
    '[BBCCF-C47]': {
      table: 'Cases',
      column: 'IsClosed',
      dim: '[Cases.IsClosed]',
      datatype: 'text',
      title: 'IsClosed',
      filter: { explicit: true, multiSelection: true, members: ['true'] },
    },
  },
};

const baseWidget = dashboardWithSharedFormulas.widgets?.[0];
if (!baseWidget) throw new Error('shared-formula dashboard mock has no widget');

const categories: Panel = {
  name: 'categories',
  items: [
    {
      jaql: {
        table: 'Cases',
        column: 'Priority',
        dim: '[Cases.Priority]',
        datatype: 'text',
        title: 'Priority',
      },
    },
  ],
};

const measureOn = (formulaOid: string) => ({
  type: 'measure' as const,
  formula: '[7A55C-F14]',
  // WidgetDto types a formula context as already resolved; a saved widget holds the reference
  context: { '[7A55C-F14]': { formulaRef: formulaOid } } as unknown as Record<
    string,
    FormulaContext
  >,
  title: '# of Critical Cases',
});

const widgetWithPanels = (oid: string, panels: Panel[]): WidgetDto => ({
  ...baseWidget,
  oid,
  title: oid,
  metadata: { ...baseWidget.metadata, panels },
});

/** A shared formula in a value and in a measure filter (the same reference in both). */
export const widgetWithSharedFormulaInValueAndFilter = widgetWithPanels('value-and-filter', [
  categories,
  { name: 'values', items: [{ jaql: measureOn(CLOSED_CASES_FORMULA_OID) }] },
  { name: 'break by', items: [] },
  {
    name: 'filters',
    items: [
      {
        jaql: {
          table: 'Cases',
          column: 'Priority',
          dim: '[Cases.Priority]',
          datatype: 'text',
          title: 'Priority',
          filter: { explicit: true, multiSelection: true, members: ['Critical'] },
        },
      },
      {
        jaql: {
          ...measureOn(CLOSED_CASES_FORMULA_OID),
          datatype: 'numeric',
          filter: { fromNotEqual: 1, isBetween: false },
        },
      },
    ],
  },
]);

/** A value whose shared formula was deleted. */
export const widgetWithDeletedSharedFormula = widgetWithPanels('deleted-formula', [
  categories,
  { name: 'values', items: [{ jaql: measureOn(DELETED_FORMULA_OID) }] },
  { name: 'break by', items: [] },
  { name: 'filters', items: [] },
]);

/** One value with a loadable shared formula, another with a deleted one. */
export const widgetWithLoadableAndDeletedSharedFormulas = widgetWithPanels('loadable-and-deleted', [
  categories,
  {
    name: 'values',
    items: [
      { jaql: measureOn(CLOSED_CASES_FORMULA_OID) },
      { jaql: { ...measureOn(DELETED_FORMULA_OID), title: 'Resolved Tickets' } },
    ],
  },
  { name: 'break by', items: [] },
  { name: 'filters', items: [] },
]);
