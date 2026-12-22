import { type CustomContextProviderProps } from '@sisense/sdk-ui/internal';

import type { AnyComponentFunction } from './types';
import type { DataObserver } from './utils/data-observer';

/** @internal */
export type ContextConnector<P extends CustomContextProviderProps<unknown>> = {
  propsObserver: DataObserver<P>;
  providerComponent: AnyComponentFunction<P>;
};
