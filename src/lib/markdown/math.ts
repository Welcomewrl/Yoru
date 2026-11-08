/**
 * Math pipeline: turns `siteConfig.math` into remark/rehype plugin entries.
 *
 * Both engines render at build time, never in the browser:
 * - `katex`: remark-math parses `$…$` / `$$…$$`, rehype-katex emits KaTeX HTML
 *   (plus MathML for assistive technology). The KaTeX stylesheet is imported by
 *   src/components/math/MathStyles.astro, which the article page only renders
 *   when this pipeline says KaTeX is active.
 * - `mathjax`: remark-math parses, rehype-mathjax converts TeX into
 *   self-contained SVG (font paths travel with each formula, no CDN and no font
 *   injection, so no stylesheet is needed).
 *
 * With `siteConfig.math.enabled === false` both lists stay empty: unified never
 * runs a math plugin and the build never pulls KaTeX/MathJax into any page.
 */
import type { RehypePlugins, RemarkPlugins } from '@astrojs/markdown-remark';
import rehypeKatex from 'rehype-katex';
import rehypeMathjax from 'rehype-mathjax';
import remarkMath from 'remark-math';

import siteConfig from '../../config/site.config';
import type { MathEngine } from '../../config/site.config';

/** Resolved math pipeline, derived once from siteConfig. */
export interface MathPipeline {
  /** Whether math parsing/rendering is mounted at build time. */
  enabled: boolean;
  /** Configured engine; kept for template/QA reporting even when disabled. */
  engine: MathEngine;
  /** remark plugins: TeX delimiters -> mdast `math` / `inlineMath` nodes. */
  remarkPlugins: RemarkPlugins;
  /** rehype plugins: math nodes -> KaTeX HTML or MathJax SVG. */
  rehypePlugins: RehypePlugins;
}

/** KaTeX emits HTML for layout and MathML for screen readers. */
const KATEX_OPTIONS = { output: 'htmlAndMathml' } as const;

/**
 * MathJax SVG with `fontCache: 'none'`: every formula carries its own glyph
 * definitions, so a page never depends on shared `<style>`/font files.
 */
const MATHJAX_OPTIONS = { svg: { fontCache: 'none' } } as const;

function createMathPipeline(): MathPipeline {
  if (!siteConfig.math.enabled) {
    return {
      enabled: false,
      engine: siteConfig.math.engine,
      remarkPlugins: [],
      rehypePlugins: [],
    };
  }

  const remarkPlugins: RemarkPlugins = [[remarkMath, { singleDollarTextMath: true }]];
  const rehypePlugins: RehypePlugins =
    siteConfig.math.engine === 'katex'
      ? [[rehypeKatex, KATEX_OPTIONS]]
      : [[rehypeMathjax, MATHJAX_OPTIONS]];

  return { enabled: true, engine: siteConfig.math.engine, remarkPlugins, rehypePlugins };
}

export const MATH_PIPELINE: MathPipeline = createMathPipeline();
