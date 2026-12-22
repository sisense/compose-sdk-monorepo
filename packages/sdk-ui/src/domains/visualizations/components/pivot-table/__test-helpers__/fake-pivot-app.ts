import { measureFactory } from '@sisense/sdk-data';
import type { JaqlRequest, PivotQueryClient, SocketI } from '@sisense/sdk-pivot-query-client';
import { DimensionalQueryClient } from '@sisense/sdk-query-client';
import type { HttpClient } from '@sisense/sdk-rest-client';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { ClientApplication } from '@/infra/app/types';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';
import type { PivotTableProps } from '@/props';

type Chunk = readonly [type: string, data: unknown];
type MessageCallback = (type: string, data: unknown) => void;

const CATEGORIES = ['Cameras', 'GPS Devices', 'Monitors'];
const AGE_RANGES = ['0-18', '19-24', '25-34'];
const CONDITIONS = ['New', 'Used'];

/** `[cost, revenue]` of one category, age range and condition. */
const getCell = (category: number, ageRange: number, condition: number) => {
  const cost = 1000 * (category + 1) + 100 * (ageRange + 1) + 10 * (condition + 1);
  return [cost, 2 * cost];
};

const sum = (cells: number[][]) =>
  cells.reduce((total, cell) => total.map((value, i) => value + cell[i]), [0, 0]);

/** A row of data: the cells of every condition, then their total. */
const getRowData = (categories: number[], ageRanges: number[]) => {
  const byCondition = CONDITIONS.map((_, condition) =>
    sum(categories.flatMap((c) => ageRanges.map((a) => getCell(c, a, condition)))),
  );
  return [...byCondition, sum(byCondition)].flat();
};

const allCategories = [...CATEGORIES.keys()];
const allAgeRanges = [...AGE_RANGES.keys()];

/** What the server sends for {@link fakePivotProps}, in its order. */
const chunks: readonly Chunk[] = [
  [
    'headers',
    {
      children: CONDITIONS.map((value, i) => ({ value, index: 2 * i })),
      index: 2 * CONDITIONS.length,
      columnsCount: CONDITIONS.length,
      totalColumnsCount: CONDITIONS.length,
    },
  ],
  ['grand', { data: getRowData(allCategories, allAgeRanges) }],
  ['metadata', { isSingleBranchTree: false }],
  ...CATEGORIES.map(
    (value, category): Chunk => [
      'data',
      {
        data: [
          {
            value,
            data: getRowData([category], allAgeRanges),
            children: AGE_RANGES.map((ageRange, i) => ({
              value: ageRange,
              data: getRowData([category], [i]),
            })),
          },
        ],
      },
    ],
  ),
  ['dataFinish', { rowsCount: CATEGORIES.length * AGE_RANGES.length }],
  ['totalRows', { rowsCount: CATEGORIES.length * AGE_RANGES.length, limitReached: false }],
  ['finish', ''],
];

/** Answers every pivot query with {@link chunks}, in place of the server. */
class FakePivotServerSocket implements SocketI {
  /** How many pivot queries were sent. */
  queryCount = 0;

  private readonly callbacks = new Map<string, MessageCallback>();

  isReady() {
    return true;
  }

  on() {}

  off() {}

  trigger() {}

  onMessage(type: string | undefined, queryGuid: string | undefined, callback: MessageCallback) {
    const key = `${type}-${queryGuid}`;
    this.callbacks.set(key, callback);
    return () => {
      this.callbacks.delete(key);
    };
  }

  send(event: string, jaql: JaqlRequest) {
    if (event !== 'pivot') {
      return;
    }
    this.queryCount += 1;
    setTimeout(() => {
      chunks.forEach(([type, data]) =>
        this.callbacks.get(`${type}-${jaql.queryGuid}`)?.(type, data),
      );
    });
  }
}

/**
 * A pivot table with rows (category with subtotals, age range), columns (condition), two values and
 * grand totals: the only query the fake server knows the answer to.
 */
export const fakePivotProps: PivotTableProps = {
  dataSet: DM.DataSource,
  dataOptions: {
    rows: [{ column: DM.Category.Category, includeSubTotals: true }, DM.Commerce.AgeRange],
    columns: [DM.Commerce.Condition],
    values: [
      measureFactory.sum(DM.Commerce.Cost, 'Total Cost'),
      measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue'),
    ],
    grandTotals: { rows: true, columns: true },
  },
};

/**
 * Creates a Sisense context whose pivot queries are answered in memory, so a pivot table draws
 * real cells without a Sisense instance. Everything between the query and the cell is real.
 *
 * @returns The context, and the socket, which counts the queries.
 */
export const createFakePivotContext = () => {
  const socket = new FakePivotServerSocket();
  const pivotQueryClient = {
    socketBuilder: { socket },
    queryData: () => Promise.resolve({}),
  } as unknown as PivotQueryClient;
  const httpClient = {
    url: 'http://localhost',
    auth: {},
    post: () => Promise.resolve({}),
  } as unknown as HttpClient;

  const context: SisenseContextPayload = {
    app: {
      httpClient,
      pivotQueryClient,
      queryClient: new DimensionalQueryClient(httpClient, pivotQueryClient),
      settings: {
        trackingConfig: { enabled: false },
        translationConfig: { language: 'en-US', customTranslations: [] },
        loadingIndicatorConfig: { enabled: true, delay: 0 },
      },
    } as unknown as ClientApplication,
    isInitialized: true,
    tracking: { enabled: false, packageName: '' },
    errorBoundary: { showErrorBox: true },
  };
  return { context, socket };
};
