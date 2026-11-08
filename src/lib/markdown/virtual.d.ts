/**
 * Build-time virtual module provided by astro.config.ts (`mathStylesPlugin`).
 *
 * It imports the KaTeX stylesheet (and the KaTeX-only layout rules) when math
 * is enabled with the KaTeX engine, and is an empty module otherwise. Import it
 * for its side effect from pages that render math; no runtime API exists.
 */
declare module 'virtual:yoru-math-styles';
