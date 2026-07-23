// uno.config.ts
import { defineConfig, presetUno } from 'unocss'

export default defineConfig({
  presets: [presetUno()],
  preflights: [
    {
      getCSS: () => `
        :root {
          --color-text: #1a1a1a;
          --color-primary: #4FBCE3;
          --color-hover-bg: rgba(79, 188, 227, 0.15);
          --color-hover-shadow: rgba(79, 188, 227, 0.08);
          --color-nav-bg: rgba(255, 255, 255, 0.4);
          --color-border: rgba(108, 136, 175, 0.18);
          --color-glow: rgba(255, 255, 255, 0.45);
          --color-shadow: rgba(0, 0, 0, 0.12);
          --menu-min-width: 100px;
          --hamburger-offset-y: 0px;
          --mobile-menu-top: 58px;
        }

        /* ========== 光晕伪元素 ========== */
        nav::after,
        .dropdown-menu::after,
        .mobile-menu::after {
          content: '';
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 0;
          border-radius: inherit;
          background: radial-gradient(
            circle 80px at var(--mouse-x, 50%) var(--mouse-y, 50%),
            var(--color-glow) 0%,
            transparent 80%
          );
          opacity: var(--glow-opacity, 0);
          transition: opacity 0.2s;
        }

        /* 保证菜单内容在光晕上方 */
        .dropdown-menu > *,
        .mobile-menu > * {
          position: relative;
          z-index: 1;
        }
      `,
    },
  ],
  shortcuts: {
    'nav-link':
      'no-underline text-[var(--color-text)] text-[0.95rem] px-[0.8rem] py-[0.5rem] ' +
      'rounded-[0.5rem] transition-all duration-200 ease-out ' +
      'hover:bg-[var(--color-hover-bg)] hover:shadow-[0_0_0_6px_var(--color-hover-shadow)] ' +
      'hover:scale-[1.02] hover:-translate-y-[1px] active:scale-95',

    'logo-base':
      'flex items-center gap-2 no-underline text-[var(--color-primary)] font-bold text-[1.1rem] ' +
      'rounded-[0.75rem] bg-transparent border-none cursor-pointer -ml-4 min-w-20 px-[0.8rem] py-[0.5rem] ' +
      'transition-all duration-200 ease-out active:scale-95',

    'dropdown-trigger':
      'bg-transparent border-none [font-family:inherit] text-[var(--color-text)] cursor-pointer ' +
      'px-[0.8rem] py-[0.5rem] rounded-[0.5rem] no-underline text-[0.95rem] leading-none ' +
      'transition-all duration-200 ease-out ' +
      'hover:bg-[var(--color-hover-bg)] hover:shadow-[0_0_0_6px_var(--color-hover-shadow)] ' +
      'hover:scale-[1.02] hover:-translate-y-[1px] active:scale-95',


    'dropdown-menu':
      'absolute top-[calc(100%+8px)] left-0 min-w-[var(--menu-min-width)] ' +
      'bg-[var(--color-nav-bg)] backdrop-blur-[20px] backdrop-saturate-[180%] ' +
      'border border-[var(--color-border)] rounded-[0.75rem] ' +
      'shadow-[0_4px_12px_rgba(0,0,0,0.08),0_1px_4px_rgba(0,0,0,0.12)] ' +
      'py-2 px-0 list-none m-0 z-200 ' +
      'opacity-0 -translate-y-[4px] pointer-events-none ' +    // 修复： -4px → -[4px]
      'transition-opacity transition-transform duration-200 ease-out',


    'dropdown-menu.open': '!opacity-100 !translate-y-0 !pointer-events-auto',

    'dropdown-item':
      'block px-[1.2rem] py-[0.5rem] text-[var(--color-text)] no-underline text-[0.9rem] ' +
      'rounded-[0.4rem] mx-[0.3rem] my-[0.1rem] !transform-none ' +
      'transition-all duration-200 ease-out ' +
      'hover:bg-[var(--color-hover-bg)] hover:scale-[1.02]',


    'mobile-menu':
      'fixed top-[var(--mobile-menu-top)] right-4 min-w-[var(--menu-min-width)] ' +
      'bg-[var(--color-nav-bg)] backdrop-blur-[20px] backdrop-saturate-[180%] ' +
      'border border-[var(--color-border)] rounded-[0.75rem] ' +
      'shadow-[0_4px_12px_rgba(0,0,0,0.08),0_1px_4px_rgba(0,0,0,0.12)] ' +
      'opacity-0 -translate-y-[4px] pointer-events-none ' +    // 修复： -4px → -[4px]
      'transition-opacity transition-transform duration-200 ease-out z-200 ' +
      'py-2 px-0',


    'mobile-menu.open': '!opacity-100 !translate-y-0 !pointer-events-auto',

    'mobile-menu-item':
      'block no-underline text-[var(--color-text)] text-[0.95rem] px-4 py-3 ' +
      'rounded-[0.5rem] !transform-none ' +
      'transition-all duration-200 ease-out ' +
      'hover:bg-[var(--color-hover-bg)] hover:scale-[1.02]',

    'hamburger-btn':
      'text-[1.5rem] cursor-pointer text-[var(--color-text)] ' +
      'hidden items-center justify-center translate-y-[var(--hamburger-offset-y)] ' +
      'lt-md:flex',
  },
})