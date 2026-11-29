// src/i18n/types.ts — shared types of the typed UI dictionary.

/** Values accepted by `{placeholder}` interpolation. */
export type InterpolationParams = Record<string, string | number>;

/** Widen the literal leaves of a dictionary to `string`. */
export type DeepDictionary<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepDictionary<T[K]>;
};

/** Every dot path of a dictionary, e.g. `'nav.drawer.open'`. */
export type DictionaryKey<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${DictionaryKey<T[K]>}`;
}[keyof T & string];
