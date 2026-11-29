// src/config/theme.config.ts — 全站基础颜色配置。由 BaseLayout 读取并注入为 CSS 变量。
export const themeColors = {
  light: {
    bg: '#f5f7fb',          // slate-50
    sheetBg: '#e3e9f4',     // indigo-50 / slate-100
    sheetBorder: '#c9d3e1', // slate-300
  },
  dark: {
    bg: '#020617',          // slate-950
    sheetBg: '#1e293b',     // slate-800
    sheetBorder: '#334155', // slate-700
  },
};
