// src/lib/markdown/walk.ts — hast traversal helpers shared by the prose plugins.
import type { Element, ElementContent, Root } from 'hast';
import type { VFile } from 'vfile';

/** Root or element: anything that owns a `children` array of content nodes. */
export type HastParent = Root | Element;

/** Elements whose subtree the prose plugins never touch. */
const OPAQUE_TAGS = new Set(['pre', 'code', 'kbd', 'samp', 'script', 'style', 'textarea']);

/** Attributes that mark an opaque subtree (`data-code-block` on its `figure`). */
const OPAQUE_PROPERTIES = ['dataCodeBlock'];

export interface WalkContext {
  /** Element (or root) that owns the visited node. */
  parent: HastParent;
  /** Index of the visited node inside `parent.children`. */
  index: number;
}

/** Visitor result: keep the node, keep it without descending, or replace it. */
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

/** Depth-first walk over elements, with optional node replacement. */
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

/** Whether a tree already contains MDX nodes. */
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

/** Visitor result for MDX JSX elements: keep, skip descent, or replace. */
export type MdxReplaceResult = void | 'skip' | MdxJsxElementNode;

/** Visit every MDX JSX element in a tree, including nested ones. */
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

/** `Object.hasOwn` without requiring the ES2022 lib. */
export function hasOwn(target: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(target, key);
}
