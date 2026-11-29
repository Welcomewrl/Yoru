// src/lib/markdown/math.ts — math plugin entries derived from `siteConfig.math`.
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

/** MathJax SVG with a per-formula font cache (no shared font files). */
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

/** TeX delimiters that render to math; fenced/inline code is stripped first. */
const MATH_PATTERNS = [
  /\$\$[\s\S]*?\$\$/,
  /\\\[[\s\S]*?\\\]/,
  /\\\([\s\S]*?\\\)/,
  /\$(?!\s)[^$\n]+?\$/,
  /\\begin\{(?:equation|align|gather|multline|cases)\*?\}/,
];

/** Whether Markdown content needs the KaTeX stylesheet. */
export function hasMathContent(markdown: string): boolean {
  if (!MATH_PIPELINE.enabled) {
    return false;
  }
  const stripped = markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/~~~[\s\S]*?~~~/g, '')
    .replace(/`[^`\n]*`/g, '');
  return MATH_PATTERNS.some((pattern) => pattern.test(stripped));
}
