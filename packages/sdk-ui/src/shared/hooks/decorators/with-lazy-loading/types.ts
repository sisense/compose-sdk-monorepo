import type { AnyArray, AnyObject, RestApiHookState } from '@/shared/utils/utility-types';

/** A range of items to load. */
export type Slice = {
  /** Number of items. */
  count: number;
  /** Index of the first item. */
  offset: number;
};

type Sliceable = Partial<Slice>;
type Enableable = { enabled?: boolean };

/** Params of a hook that can be decorated with lazy loading. */
export type RestApiHookParams = Sliceable & Enableable & AnyObject;

/** Hook params without the slice (`count` and `offset`) params. */
export type UnsliceableParams<Params extends RestApiHookParams> = Omit<Params, keyof Slice>;

/** Configuration of the lazy-loading decorator. */
export type LazyLoadingConfig = {
  /** Number of items to load initially. */
  initialCount: number;
  /** Number of items each `loadMore` call adds. */
  chunkSize: number;
  /** The key under which the hook returns its data. */
  dataKey: string;
};

/** A REST API hook that accepts `count` and `offset` params. */
export type SliceableRestApiHook<
  Params extends RestApiHookParams,
  DataKey extends string,
  SuccessDataType extends AnyArray,
> = (params: Params) => RestApiHookState<DataKey, SuccessDataType>;

/** Adds a `loadMore` function to an object. */
export type WithLoadMore<ReturnObject> = ReturnObject & {
  loadMore: () => void;
};

/** A hook decorated with lazy loading: it takes no slice params and returns `loadMore`. */
export type HookWithLazyLoading<
  HookParams extends RestApiHookParams,
  DataKey extends string,
  SuccessDataType extends AnyArray,
  Hook extends SliceableRestApiHook<HookParams, DataKey, SuccessDataType>,
> = (params: UnsliceableParams<HookParams>) => WithLoadMore<ReturnType<Hook>>;

/** A loaded chunk of data together with the slice it was loaded for. */
export type DataChunk = {
  /** The requested slice. */
  slice: Slice;
  /** The loaded items. */
  data: AnyArray;
};

/** Execution status of a decorated hook. */
export type HookExecutionStatus = 'success' | 'error' | 'loading';
