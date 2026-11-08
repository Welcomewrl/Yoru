/**
 * Shared types of the typed UI dictionary (docs/feature-spec.md §12).
 *
 * The canonical shape lives in `./zh-CN.ts`: it is declared `as const`, so every
 * leaf is a literal, and {@link DeepDictionary} widens those literals back to
 * `string` while keeping the exact nesting. `./en.ts` annotates its object with
 * `Dictionary`, which is what makes a missing (or extra) key a compile error
 * instead of a silent fallback at runtime.
 */

/** Values accepted by `{placeholder}` interpolation. */
export type InterpolationParams = Record<string, string | number>;

/**
 * Widen the literal leaves of a dictionary module to `string`.
 *
 * `{ nav: { more: '更多' } } as const` becomes `{ nav: { more: string } }`, so a
 * translation may carry any copy while its structure stays pinned to zh-CN.
 */
export type DeepDictionary<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepDictionary<T[K]>;
};

/**
 * Every dot path of a dictionary, e.g. `'nav.drawer.open'`.
 *
 * Leaves are detected structurally (`T[K] extends string`), so a group that
 * accidentally holds a string where an object is expected surfaces as a type
 * error rather than as a bogus key.
 */
export type DictionaryKey<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${DictionaryKey<T[K]>}`;
}[keyof T & string];
