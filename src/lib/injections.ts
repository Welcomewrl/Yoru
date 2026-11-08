/**
 * Declarative plugin injection (siteConfig.injections, docs/feature-spec.md §6).
 *
 * The configuration is resolved once per build into raw HTML fragments that the
 * layout drops in with `set:html`. Four mount points exist:
 * - head       → just before </head>
 * - body-start → right after <body>
 * - body-end   → just before </body>
 * - footer     → inside the site footer region
 *
 * Three entry types:
 * - inline: the snippet is emitted verbatim, no escaping and no wrapper;
 * - module: `<script type="module" src="…">` pointing at an external URL;
 * - npm:    the file is read from `node_modules/<package>/<file>` and inlined —
 *           `.css` becomes `<style>`, anything else becomes `<script>`. When
 *           `file` is omitted the package entry is resolved through its
 *           package.json `module` → `browser` → `main` fields.
 *
 * npm entries are NOT bundled: no import/require resolution happens, so only
 * UMD/IIFE scripts or plain CSS can be inlined. A script file that still
 * contains `import`/`export`/`require(` fails the build with the package and
 * file path instead of silently breaking in the browser.
 *
 * CSP: no nonce is generated. Sites with a strict Content-Security-Policy must
 * allow the injected sources themselves (or inject them through the `module`
 * type with an allowed origin).
 *
 * Comments vs injections: the two systems are independent and never
 * deduplicated. If `siteConfig.comments` already loads giscus/Waline, do not
 * inject the same script here as well — it would load twice.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';

import siteConfig from '../config/site.config';
import type { InjectionEntry, InjectionPosition, NpmInjectionEntry } from '../config/site.config';

export type { InjectionEntry, InjectionPosition };

/** Module syntax that cannot run from a plain inlined script. */
const MODULE_SYNTAX_PATTERN = /(^|[\s;{}])(import|export)\s|\brequire\s*\(/m;

/** Package entry fields considered when `file` is omitted, in priority order. */
const PACKAGE_ENTRY_FIELDS = ['module', 'browser', 'main'] as const;

interface PackageManifest {
  module?: unknown;
  browser?: unknown;
  main?: unknown;
}

/** Rendered fragments per mount point, computed once per build. */
const fragmentCache = new Map<InjectionPosition, string>();

function fail(message: string): never {
  throw new Error(`[injections] ${message}`);
}

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Serialize `attributes` into a tag attribute string (`defer: ''` → bare attribute). */
function renderAttributes(attributes: Record<string, string> | undefined): string {
  if (!attributes) {
    return '';
  }
  return Object.entries(attributes)
    .map(([name, value]) =>
      value === '' ? ` ${escapeAttribute(name)}` : ` ${escapeAttribute(name)}="${escapeAttribute(value)}"`,
    )
    .join('');
}

function resolvePackageDirectory(packageName: string): string | null {
  if (packageName.includes('..') || packageName.startsWith('/') || packageName.includes('\\')) {
    fail(`npm entry has an invalid package name "${packageName}"`);
  }

  try {
    const fromHere = createRequire(import.meta.url);
    return join(fromHere.resolve(`${packageName}/package.json`), '..');
  } catch {
    const direct = join(process.cwd(), 'node_modules', packageName);
    return existsSync(direct) ? direct : null;
  }
}

function readManifest(packageName: string, packageDir: string): PackageManifest {
  const manifestPath = join(packageDir, 'package.json');
  if (!existsSync(manifestPath)) {
    fail(`npm package "${packageName}" has no package.json at ${manifestPath}`);
  }
  try {
    return JSON.parse(readFileSync(manifestPath, 'utf8')) as PackageManifest;
  } catch (error) {
    fail(`npm package "${packageName}" has an unreadable package.json: ${String(error)}`);
  }
}

function resolveNpmFile(entry: NpmInjectionEntry, packageDir: string): string {
  const packageName = entry.package;

  if (entry.file !== undefined && entry.file.length > 0) {
    const candidate = resolve(packageDir, entry.file);
    if (!candidate.startsWith(packageDir + sep)) {
      fail(`npm package "${packageName}" file "${entry.file}" escapes the package directory`);
    }
    if (!existsSync(candidate) || !statSync(candidate).isFile()) {
      fail(
        `npm package "${packageName}" file "${entry.file}" does not exist (looked at ${candidate}). ` +
          'Check the installed package version and the "file" field in siteConfig.injections.',
      );
    }
    return candidate;
  }

  const manifest = readManifest(packageName, packageDir);
  for (const field of PACKAGE_ENTRY_FIELDS) {
    const value = manifest[field];
    if (typeof value !== 'string' || value.length === 0) {
      continue;
    }
    const candidate = resolve(packageDir, value);
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }

  fail(
    `npm package "${packageName}" has no "file" and none of module/browser/main resolves to a file. ` +
      'Set "file" in siteConfig.injections.',
  );
}

function renderNpmEntry(entry: NpmInjectionEntry): string {
  const packageDir = resolvePackageDirectory(entry.package);
  if (packageDir === null) {
    fail(
      `npm package "${entry.package}" is not installed under node_modules. ` +
        'Add it to package.json dependencies before injecting it.',
    );
  }

  const filePath = resolveNpmFile(entry, packageDir);
  const source = readFileSync(filePath, 'utf8');
  const attributes = entry.attributes;

  if (filePath.endsWith('.css')) {
    return `<style${renderAttributes(attributes)}>${source}</style>`;
  }

  if (MODULE_SYNTAX_PATTERN.test(source)) {
    fail(
      `npm package "${entry.package}" file "${filePath}" contains import/export/require; ` +
        'npm injections inline the file as-is and do not bundle it. Use a UMD/IIFE build or a CSS file.',
    );
  }

  const scriptAttributes: Record<string, string> = { ...attributes };
  delete scriptAttributes.src;
  return `<script${renderAttributes(scriptAttributes)}>${source}</script>`;
}

function renderEntry(entry: InjectionEntry): string {
  switch (entry.type) {
    case 'inline':
      return entry.content;
    case 'module': {
      const attributes: Record<string, string> = { ...entry.attributes };
      delete attributes.src;
      delete attributes.type;
      return `<script type="module" src="${escapeAttribute(entry.src)}"${renderAttributes(attributes)}></script>`;
    }
    case 'npm':
      return renderNpmEntry(entry);
  }
}

/** Entries configured for one mount point, in declaration order. */
function entriesFor(position: InjectionPosition): InjectionEntry[] {
  return siteConfig.injections.filter((entry) => entry.position === position);
}

/**
 * Raw HTML for one mount point; an empty string when nothing is configured for
 * it. Components render it with `set:html` only when non-empty, so a position
 * without injections adds no node to the document.
 */
export function getInjectionHtml(position: InjectionPosition): string {
  const cached = fragmentCache.get(position);
  if (cached !== undefined) {
    return cached;
  }
  const html = entriesFor(position)
    .map((entry) => renderEntry(entry))
    .join('\n');
  fragmentCache.set(position, html);
  return html;
}
