// src/lib/markdown/code-block.ts — build-time code block chrome.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Element, ElementContent, Root, RootContent } from 'hast';
import type { ShikiTransformer } from 'shiki';

import { isHighlightedLine, parseCodeMeta, type CodeMeta } from './code-meta';

/** Shiki dual themes, shared with the stylesheet. */
export const CODE_THEMES = { light: 'github-light', dark: 'github-dark' } as const;

/** Stylesheet and behaviour script injected into pages that contain code blocks. */
const CODE_STYLES_PATH = 'src/components/post/code-block.css';
const CODE_SCRIPT_PATH = 'src/scripts/code-copy.js';

/** Copy/check icon paths (Lucide 24px geometry), rendered inline in the header. */
const COPY_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
const CHECK_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

interface CodeBlockAssets {
  styles: string;
  script: string;
}

let assetsCache: CodeBlockAssets | null = null;

function readAsset(relativePath: string): string {
  try {
    return readFileSync(join(process.cwd(), relativePath), 'utf8');
  } catch (error) {
    throw new Error(`[code-block] cannot read ${relativePath}: ${String(error)}`);
  }
}

function codeBlockAssets(): CodeBlockAssets {
  assetsCache ??= {
    styles: readAsset(CODE_STYLES_PATH),
    script: readAsset(CODE_SCRIPT_PATH),
  };
  return assetsCache;
}

interface ParsedFence {
  meta: CodeMeta;
  /** Original source lines, used to detect `+`/`-` diff lines. */
  lines: string[];
}

const fenceCache = new WeakMap<object, ParsedFence>();

function rawMeta(meta: { __raw?: string } | undefined): string {
  return typeof meta?.__raw === 'string' ? meta.__raw : '';
}

/** Parse the fence meta once per code block (the meta object is per block). */
function parsedFence(context: { options: { meta?: { __raw?: string } }; source: string }): ParsedFence {
  const key = context.options.meta;
  if (key && typeof key === 'object') {
    const cached = fenceCache.get(key);
    if (cached) {
      return cached;
    }
  }
  const parsed: ParsedFence = {
    meta: parseCodeMeta(rawMeta(context.options.meta)),
    lines: context.source.split('\n'),
  };
  if (key && typeof key === 'object') {
    fenceCache.set(key, parsed);
  }
  return parsed;
}

function addClassName(node: Element, className: string): void {
  const properties = node.properties ?? {};
  const existing = properties.className;
  const rawClassName: unknown = existing;
  const classes: string[] = Array.isArray(rawClassName)
    ? rawClassName.map(String)
    : typeof rawClassName === 'string'
      ? rawClassName.split(/\s+/)
      : [];
  if (!classes.includes(className)) {
    properties.className = [...classes, className];
  }
  node.properties = properties;
}

/** `raw` nodes are produced by rehype-raw; hast types only model parsed nodes. */
function rawNode(value: string): RootContent {
  return { type: 'raw', value } as unknown as RootContent;
}

/** Shiki transformer: stamps the fence meta and the line classes on the tree. */
export function codeMetaTransformer(): ShikiTransformer {
  return {
    name: 'yoru-code-meta',
    pre(node) {
      const { meta } = parsedFence(this);
      const properties = node.properties ?? {};
      const diffMode = meta.diff || this.options.lang === 'diff';

      properties['data-code-lang'] = this.options.lang ?? 'plaintext';
      if (meta.title !== null) {
        properties['data-code-title'] = meta.title;
      }
      if (meta.lineNumbers !== 'auto') {
        properties['data-line-numbers'] = meta.lineNumbers;
      }
      if (diffMode) {
        properties['data-code-diff'] = '';
      }

      node.properties = properties;
    },
    line(node, line) {
      const diffMode = this.options.lang === 'diff';
      if (rawMeta(this.options.meta).length === 0 && !diffMode) {
        return;
      }
      const { meta, lines } = parsedFence(this);

      if (isHighlightedLine(meta, line)) {
        addClassName(node, 'highlighted');
      }

      if (meta.diff || diffMode) {
        const text = lines[line - 1] ?? '';
        if (text.startsWith('+')) {
          addClassName(node, 'diff-add');
        } else if (text.startsWith('-')) {
          addClassName(node, 'diff-remove');
        }
      }
    },
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readProperty(node: Element, name: string): string | null {
  // Accept both the dashed and the camelCase property name.
  const camelName = name.replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase());
  const value = node.properties?.[name] ?? node.properties?.[camelName];
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(String).join(' ');
  }
  return null;
}

/** Drop Shiki's inline background/overflow so the stylesheet owns them. */
function cleanPreStyle(node: Element): void {
  const style = node.properties?.style;
  if (typeof style !== 'string') {
    return;
  }
  const kept = style
    .split(';')
    .map((declaration) => declaration.trim())
    .filter((declaration) => {
      if (declaration.length === 0) {
        return false;
      }
      const property = declaration.split(':')[0]?.trim().toLowerCase() ?? '';
      return property !== 'background-color' && property !== 'overflow-x';
    });
  node.properties = node.properties ?? {};
  node.properties.style = kept.join('; ');
}

function buildHeader(meta: CodeMeta, language: string): string {
  const parts = ['<figcaption class="code-block-header">'];

  if (meta.title !== null) {
    parts.push(
      `<span class="code-block-title" title="${escapeHtml(meta.title)}">${escapeHtml(meta.title)}</span>`,
    );
  }
  if (language.length > 0 && language !== 'plaintext') {
    parts.push(`<span class="code-block-lang">${escapeHtml(language)}</span>`);
  }

  parts.push(
    '<button class="code-copy" type="button" data-code-copy aria-label="复制代码" title="复制代码">',
    `<span class="code-copy-icon" data-icon="copy" aria-hidden="true">${COPY_ICON}</span>`,
    `<span class="code-copy-icon" data-icon="check" aria-hidden="true">${CHECK_ICON}</span>`,
    '</button>',
    '</figcaption>',
  );

  return parts.join('');
}

function buildFigure(pre: Element): Element {
  const title = readProperty(pre, 'data-code-title');
  const lineNumbers = readProperty(pre, 'data-line-numbers');
  const diff = readProperty(pre, 'data-code-diff');
  const language = readProperty(pre, 'data-code-lang') ?? 'plaintext';
  const meta: CodeMeta = {
    title,
    highlightedLines: [],
    diff: diff !== null,
    lineNumbers: lineNumbers === 'on' || lineNumbers === 'off' ? lineNumbers : 'auto',
  };

  cleanPreStyle(pre);

  const figure: Element = {
    type: 'element',
    tagName: 'figure',
    properties: {
      className: ['code-block'],
      'data-code-block': '',
      ...(meta.lineNumbers === 'auto' ? {} : { 'data-line-numbers': meta.lineNumbers }),
      ...(meta.diff ? { 'data-code-diff': '' } : {}),
    },
    children: [
      rawNode(buildHeader(meta, language)) as unknown as ElementContent,
      {
        type: 'element',
        tagName: 'div',
        properties: { className: ['code-block-body'] },
        children: [pre],
      },
    ],
  };

  return figure;
}

interface CodeBlockParent {
  node: Element | Root;
  index: number;
}

function collectCodeBlocks(tree: Root): Array<{ pre: Element; parent: CodeBlockParent }> {
  const found: Array<{ pre: Element; parent: CodeBlockParent }> = [];

  const walk = (parent: Element | Root, insideCodeBlock: boolean): void => {
    const children = (parent.children ?? []) as RootContent[];
    for (let index = 0; index < children.length; index += 1) {
      const child = children[index];
      if (child.type !== 'element') {
        continue;
      }
      if (child.tagName === 'pre' && !insideCodeBlock) {
        found.push({ pre: child, parent: { node: parent, index } });
        continue;
      }
      const isCodeBlock = child.properties?.className?.includes?.('code-block') ?? false;
      walk(child, insideCodeBlock || isCodeBlock === true);
    }
  };

  walk(tree, false);
  return found;
}

/** Rehype plugin: wrap every highlighted `<pre>` and inject the shared assets. */
export function rehypeCodeBlocks(): (tree: Root) => void {
  return (tree) => {
    const blocks = collectCodeBlocks(tree);
    if (blocks.length === 0) {
      return;
    }

    for (const { pre, parent } of blocks) {
      const figure = buildFigure(pre);
      const children = parent.node.children as RootContent[];
      children[parent.index] = figure;
      parent.node.children = children;
    }

    const { styles, script } = codeBlockAssets();
    tree.children.push(rawNode(`<style data-code-block-styles>${styles}</style>`));
    tree.children.push(
      rawNode(
        '<span class="code-copy-status" data-code-copy-status role="status" aria-live="polite"></span>' +
          `<script type="module" data-code-copy-script>${script}</script>`,
      ),
    );
  };
}
