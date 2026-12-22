/**
 * Generic utility type that allows you to merge union type.
 *
 * @example
 * ```ts
 * type T1 = {
 *   a: string;
 *   b?: number;
 * };
 * type T2 = {
 *   a: string;
 *   c: number;
 * };
 * type T3 = {
 *   a: number;
 *   d: string;
 * };
 * type MergedT = Merge<T1 | T2 | T3>;
 * // Result:
 * // {
 * //   a: string | number;
 * //   b?: number;
 * //   c?: number;
 * //   d?: string;
 * // }
 * ```
 */
export type Merge<T extends object> = {
  [k in CommonKeys<T>]: PickTypeOf<T, k>;
} & {
  [k in NonCommonKeys<T>]?: PickTypeOf<T, k>;
};

type CommonKeys<T extends object> = keyof T;

type PickType<T, K extends AllKeys<T>> = T extends { [k in K]?: unknown } ? T[K] : undefined;

type AllKeys<T> = T extends unknown ? keyof T : never;

type NonCommonKeys<T extends object> = Subtract<AllKeys<T>, CommonKeys<T>>;

type Subtract<A, C> = A extends C ? never : A;

type PickTypeOf<T, K extends string | number | symbol> = K extends AllKeys<T>
  ? PickType<T, K>
  : never;

/**
 * Abstract object with any unknown values.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
export type AnyObject = Record<string, any>;

/**
 * Empty object with no properties.
 *
 * @public
 */
export type EmptyObject = Record<string, never>;

/**
 * Any array.
 */
export type AnyArray = unknown[];
/**
 * Allows you to make a property of an object required.
 *
 * @example
 * ```ts
 * type T = {
 *   a: string;
 *   b?: number;
 *   c?: boolean;
 * };
 *
 * type TRequiredB = WithRequiredProp<T, 'b'>; // { a: string; b: number; c?: boolean; }
 * ```
 */
export type WithRequiredProp<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;
