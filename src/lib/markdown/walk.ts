/**
 * Minimal hast traversal helpers shared by the prose plugins.
 *
 * The prose plugins (images, links, headings, footnotes, tables, task lists)
 * all need the same two things: a depth-first walk over elements, and the
 * ability to replace a node with a wrapper. `unist-util-visit` would do it, but
 * it is only a transitive dependency of Astro's Markdown stack, so the theme
 * keeps its own ~60-line walker instead of importing a package it does not
 * declare. The walker also centralises one rule the plugins must agree on:
 * **code blocks are opaque**. Nothing inside `<pre>`, `<code>`, `<script>`,
 * `<style>` or `figure[data-code-block]` is ever rewritten, so the code-block
 * pipeline (line numbers, copy button, diff highlighting) stays the only owner
 * of that subtree.
 *
 * MDX note: in `.mdx` files inline JSX elements are `mdxJsxFlowElement` /
 * `mdxJsxTextElement` nodes rather than hast elements. `walkMdxJsxElements`
 * exposes them with a small structural type so the image plugin can treat
 * `<img src="…" />` in MDX like an `<img>` element; the rest of the prose
 * plugins only ever see real hast elements, which is enough for Markdown.
 */
import type { Element, ElementContent, Root } from 'hast';
import type { VFile } from 'vfile';

/** Root or element: anything that owns a `children` array of content nodes. */
export type HastParent = Root | Element;

/** Elements whose subtree the prose plugins never touch. */
const OPAQUE_TAGS = new Set(['pre', 'code', 'kbd', 'samp', 'script', 'style', 'textarea']);

/**
 * Attributes that mark an opaque subtree. `data-code-block` is the marker the
 * code-block pipeline puts on its `figure` wrapper (t22).
 */
const OPAQUE_PROPERTIES = ['dataCodeBlock'];

export interface WalkContext {
  /** Element (or root) that owns the visited node. */
  parent: HastParent;
  /** Index of the visited node inside `parent.children`. */
  index: number;
}

/**
 * Visitor result:
 * - `undefined` / `null`: keep the node and continue into its children;
 * - `'skip'`: keep the node but do not descend;
 * - an element or array of elements: replace the node (replacements are not
 *   re-visited, so a wrapper cannot trigger an infinite wrap).
 */
export type ReplaceResult = void | null | 'skip' | Element | Element[];

/** Whether a node is a hast element (const-narrowing helper). */
export function isElement(node: unknown): node is Element {
  return typeof node === 'object' && node !== null && (node as { type?: unknown }).type === 'element';
}

/** Whether an element (or any ancestor already skipped by the walk) is opaque. */
export function isOpaque(element: Element): boolean {
  if (OPAQUE_TAGS.has(element.tagName)) {
    return true;
  }
  const properties = element.properties ?? {};
  return OPAQUE_PROPERTIES.some((name) => name in properties);
}

/**
 * Depth-first walk over elements, with optional node replacement.
 *
 * Non-element children (text, comments, raw HTML) are skipped by the visitor
 * but still traversed as part of their parent; raw HTML nodes are only visible
 * here before the HTML is parsed, which is why the pipeline runs
 * `rehypeProseRawHtml` first (see raw-html.ts).
 */
export function walkElements(parent: HastParent, visitor: (element: Element, context: WalkContext) => ReplaceResult): void {
  const children = parent.children;
  for (let index = 0; index < children.length; index += 1) {
    const child = children[index];
    if (!isElement(child) || isOpaque(child)) {
      continue;
    }
    const result = visitor(child, { parent, index });
    if (result === 'skip') {
      continue;
    }
    if (result === undefined || result === null) {
      walkElements(child, visitor);
      continue;
    }
    const replacements = Array.isArray(result) ? result : [result];
    children.splice(index, 1, ...replacements);
    index += replacements.length - 1;
  }
}

/** Class list of an element (hast stores `className` as an array). */
export function classNames(element: Element): string[] {
  const value: unknown = element.properties?.className;
  if (Array.isArray(value)) {
    return value.map((item) => String(item));
  }
  if (typeof value === 'string' && value.length > 0) {
    return value.split(/\s+/).filter(Boolean);
  }
  return [];
}

/** Append a class name without duplicating it. */
export function addClass(element: Element, name: string): void {
  const existing = classNames(element);
  if (existing.includes(name)) {
    return;
  }
  element.properties = { ...element.properties, className: [...existing, name] };
}

/** Plain text of a subtree (used for heading anchor labels). */
export function textContent(node: ElementContent | Element): string {
  if (node.type === 'text') {
    return node.value;
  }
  if (isElement(node)) {
    return node.children.map((child) => textContent(child)).join('');
  }
  return '';
}

/** Whether a path/URL belongs to an MDX file (MDX parses inline HTML itself). */
export function isMdxFile(file: VFile | undefined): boolean {
  const path = file?.path;
  return typeof path === 'string' && path.toLowerCase().endsWith('.mdx');
}

/**
 * Whether a tree already contains MDX nodes.
 *
 * Safety net next to `isMdxFile`: the MDX integration runs `rehype-raw` before
 * user plugins, so raw nodes are already gone there and re-running the HTML
 * parser over MDX JSX nodes would be wrong (and could throw). Detecting the
 * node types makes the skip independent of how the vfile path was populated.
 */
export function containsMdxNodes(tree: unknown): boolean {
  if (Array.isArray(tree)) {
    return tree.some((node) => containsMdxNodes(node));
  }
  if (typeof tree !== 'object' || tree === null) {
    return false;
  }
  const node = tree as { type?: unknown; children?: unknown };
  if (typeof node.type === 'string' && node.type.startsWith('mdx')) {
    return true;
  }
  return containsMdxNodes(node.children);
}

/** Structural view of an MDX JSX element (no dependency on MDX typings). */
export interface MdxJsxAttributeNode {
  type: 'mdxJsxAttribute';
  name: string;
  value: string | null | { type: string; value?: string };
}

export interface MdxJsxElementNode {
  type: 'mdxJsxFlowElement' | 'mdxJsxTextElement';
  name: string | null;
  attributes: MdxJsxAttributeNode[];
  children: unknown[];
}

/** Narrowing helper for `mdxJsxFlowElement` / `mdxJsxTextElement` nodes. */
export function isMdxJsxElement(node: unknown): node is MdxJsxElementNode {
  if (typeof node !== 'object' || node === null) {
    return false;
  }
  const candidate = node as { type?: unknown; name?: unknown; attributes?: unknown };
  const isJsxType = candidate.type === 'mdxJsxFlowElement' || candidate.type === 'mdxJsxTextElement';
  return isJsxType && Array.isArray(candidate.attributes);
}

/** Owner of an MDX JSX node: a node with a `children` array (root, element, JSX). */
export type MdxParentNode = { children: unknown[] };

/**
 * Visitor result for MDX JSX elements:
 * - `undefined`: keep and descend;
 * - `'skip'`: keep, do not descend;
 * - a node: replace it (replacements are not re-visited).
 */
export type MdxReplaceResult = void | 'skip' | MdxJsxElementNode;

/**
 * Visit every MDX JSX element in a tree (including nested ones).
 *
 * MDX children arrays mix JSX nodes, hast elements and expressions, so the walk
 * treats every object child uniformly and only narrows on the JSX node types.
 * Parent nodes are passed through so a plugin can decide based on context (for
 * example: never wrap an `<img>` that already sits inside an `<a>`).
 */
export function walkMdxJsxElements(
  node: unknown,
  visitor: (element: MdxJsxElementNode, parent: MdxParentNode, index: number) => MdxReplaceResult,
): void {
  if (typeof node !== 'object' || node === null) {
    return;
  }
  const children = (node as { children?: unknown }).children;
  if (!Array.isArray(children)) {
    return;
  }
  for (let index = 0; index < children.length; index += 1) {
    const child: unknown = children[index];
    if (!isMdxJsxElement(child)) {
      walkMdxJsxElements(child, visitor);
      continue;
    }
    const result = visitor(child, node as MdxParentNode, index);
    if (result === 'skip') {
      continue;
    }
    if (result === undefined) {
      walkMdxJsxElements(child, visitor);
      continue;
    }
    children.splice(index, 1, result);
  }
}

/** `Object.hasOwn` without requiring the ES2022 lib for the plugin files. */
export function hasOwn(target: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(target, key);
}
