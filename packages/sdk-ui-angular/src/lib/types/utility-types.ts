type ZipTuples<Keys extends readonly unknown[], Values extends readonly unknown[]> = {
  [K in keyof Keys]: [Keys[K], K extends keyof Values ? Values[K] : never];
};

type ZipTuplesAsObject<Keys extends readonly PropertyKey[], Values extends readonly unknown[]> = {
  [T in ZipTuples<Keys, Values>[number] as T[0]]: T[1];
};

/** Maps a function's parameters to an object keyed by the given parameter names. */
export type ArgumentsAsObject<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  Fn extends ((...params: readonly any[]) => any) | undefined,
  Keys extends readonly PropertyKey[],
> = ZipTuplesAsObject<Keys, Parameters<NonNullable<Fn>>>;

/** Parameters of a function type that may be `undefined`. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
export type Arguments<T extends ((...args: any[]) => void) | undefined> = Parameters<
  NonNullable<T>
>;
