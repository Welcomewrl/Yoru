// uno.config.ts — UnoCSS utilities mapped to design tokens.
import { defineConfig, presetWind3 } from 'unocss';

/**
 * UnoCSS config: utilities map to tokens in src/styles/tokens.css.
 * Components use these utilities or var(--token), never raw colors or durations.
 * Do not add opacity modifiers to token colors; add a token instead.
 */
export default defineConfig({
  presets: [presetWind3()],

  theme: {
    colors: {
      bg: 'var(--color-bg)',
      'bg-deep': 'var(--color-bg-deep)',
      surface: 'var(--color-surface)',
      line: 'var(--color-line)',
      edge: 'var(--color-edge)',
      'edge-soft': 'var(--color-edge-soft)',
      shadow: 'var(--color-shadow)',
      primary: 'var(--color-primary)',
      accent: 'var(--color-accent)',
      fg: 'var(--color-text)',
      'fg-soft': 'var(--color-text-soft)',
      'fg-muted': 'var(--color-text-muted)',
    },
    borderRadius: {
      sheet: 'var(--radius-sheet)',
      'sheet-sm': 'var(--radius-sheet-sm)',
      raised: 'var(--radius-raised)',
      button: 'var(--radius-button)',
      dropdown: 'var(--radius-dropdown)',
      pill: 'var(--radius-pill)',
    },
    boxShadow: {
      float: 'var(--shadow-float)',
    },
    blur: {
      sheet: 'var(--sheet-blur)',
      'sheet-raised': 'var(--sheet-blur-raised)',
    },
    duration: {
      fast: 'var(--motion-fast)',
      base: 'var(--motion-base)',
      nav: 'var(--motion-nav)',
      release: 'var(--motion-release)',
    },
    easing: {
      out: 'var(--ease-out)',
      'in-out': 'var(--ease-in-out)',
    },
    fontFamily: {
      sans: 'var(--font-sans)',
      mono: 'var(--font-mono)',
    },
  },

  shortcuts: {
    /**
     * Structural part of the acrylic primitives. Fill, edge light, blur,
     * refraction and state feedback live in src/styles/global.css so the
     * pseudo-elements stay in one place.
     */
    acrylic: 'relative isolate overflow-clip',
    'acrylic-raised': 'relative isolate overflow-clip',
    'acrylic-interactive': 'cursor-pointer select-none',

    /** Token-driven visible focus ring (the global :focus-visible rule is the baseline). */
    'focus-ring': 'focus-visible:[outline:2px_solid_var(--color-focus)] focus-visible:[outline-offset:2px]',

    /** Centered content container driven by siteConfig.layout.maxWidth. */
    'page-container': 'mx-auto w-full max-w-[var(--layout-max)] px-[var(--gutter)]',

    /** Typographic scale (§10.1): display headline and section headings. */
    display:
      '[font-size:var(--text-display)] [line-height:var(--leading-display)] [letter-spacing:var(--tracking-display)] font-[550] text-balance',
    'title-h1':
      '[font-size:var(--text-h1)] [line-height:var(--leading-tight)] [letter-spacing:var(--tracking-display)] font-[550] text-balance',
    'title-h2':
      '[font-size:var(--text-h2)] [line-height:var(--leading-tight)] [letter-spacing:var(--tracking-tight)] font-[550] text-balance',
    'title-h3':
      '[font-size:var(--text-h3)] [line-height:var(--leading-tight)] [letter-spacing:var(--tracking-tight)] font-[540]',

    /** Mono meta labels: dates, categories, counters (§10.1). */
    meta: 'font-mono [font-size:var(--text-meta)] [line-height:var(--leading-tight)] [letter-spacing:var(--tracking-meta)] uppercase tabular-nums',

    /** Hairline color for section dividers and image edges. */
    hairline: '[border-color:var(--hairline)]',
  },
});
