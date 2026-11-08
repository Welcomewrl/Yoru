#!/usr/bin/env node
/**
 * Yoru QA — build output audit.
 *
 * Audits an already-built `dist/` (or any directory produced by
 * `astro build`) against the theme contract. Everything is checked from the
 * build artifacts plus the switch values read from
 * `src/config/site.config.ts` — no Astro runtime, no third-party packages.
 *
 * Groups (run a subset with --groups):
 *   switch    switch-off guarantees: no math markers when math.enabled=false,
 *             no comment markers when comments.provider=none, no feed file or
 *             <link rel="alternate"> when seo.feed=false.
 *   search    dist/search-index.json vs article pages, field completeness and
 *             URL parity.
 *   rss       dist/rss.xml existence, item count, RFC 822 dates, channel fields.
 *   robots    dist/robots.txt and its Sitemap line.
 *   sitemap   sitemap-*.xml existence, absolute URLs, 404/search-index/rss/
 *             robots exclusion, parity with built pages.
 *   jsonld    every page has >= 1 JSON-LD block and each block JSON.parses.
 *   structure dist CSS material markers: standard backdrop-filter (never
 *             -webkit-only), @view-transition, [data-acrylic-surface], and no
 *             static will-change.
 *   h1        exactly one <h1> per page (simple regex count).
 *
 * Usage:
 *   node scripts/qa/audit.mjs [options]
 *
 * Options:
 *   --dist <dir>        build output to audit            (default: dist)
 *   --config <file>     site config with the switches    (default: src/config/site.config.ts)
 *   --out <file>        JSON report                      (default: .tmp/qa-audit.json)
 *   --groups <a,b>      only run these groups            (default: all)
 *   --allow-pending     treat pending checks as non-fatal (feature not built yet)
 *   --verbose           list every page/entry behind a check
 *   --json-only         write the JSON report, keep stdout silent
 *   --list              print group ids and exit
 *   -h, --help          show this help
 *
 * Output: the JSON report at --out plus a human summary on stdout.
 * Exit:   0 = every check passed (pending checks ignored only with
 *             --allow-pending), 1 = at least one failure, 2 = bad usage or
 *             missing build output.
 *
 * Planned consumer: t9 (acceptance run) calls this after each build and reads
 * `.tmp/qa-audit.json` for the machine-checkable part of the acceptance report.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

/** Repository root, resolved from this file so the script runs from anywhere. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Extensions scanned for text markers; binary artifacts (fonts, images) are skipped. */
const TEXT_EXT = new Set([
  '.html',
  '.htm',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.xml',
  '.txt',
  '.svg',
  '.map',
  '.webmanifest',
]);

const GROUPS = [
  {
    id: 'switch',
    title: 'switch-off guarantees (math / comments / feed)',
    run: runSwitchChecks,
  },
  {
    id: 'search',
    title: 'search index',
    run: runSearchChecks,
  },
  {
    id: 'rss',
    title: 'RSS feed',
    run: runRssChecks,
  },
  {
    id: 'robots',
    title: 'robots.txt',
    run: runRobotsChecks,
  },
  {
    id: 'sitemap',
    title: 'sitemap',
    run: runSitemapChecks,
  },
  {
    id: 'jsonld',
    title: 'JSON-LD',
    run: runJsonLdChecks,
  },
  {
    id: 'structure',
    title: 'CSS material structure',
    run: runStructureChecks,
  },
  {
    id: 'h1',
    title: 'one h1 per page',
    run: runH1Checks,
  },
];

/* ------------------------------------------------------------------ */
/* CLI                                                                */
/* ------------------------------------------------------------------ */

function usage() {
  return [
    'Usage: node scripts/qa/audit.mjs [options]',
    '',
    '  --dist <dir>      build output to audit          (default: dist)',
    '  --config <file>   site config with the switches  (default: src/config/site.config.ts)',
    '  --out <file>      JSON report                    (default: .tmp/qa-audit.json)',
    '  --groups <a,b>    only run these groups          (default: all)',
    '  --allow-pending   do not fail on pending checks',
    '  --verbose         list every page/entry behind a check',
    '  --json-only       write JSON, keep stdout silent',
    '  --list            print group ids and exit',
    '  -h, --help        show this help',
    '',
    `groups: ${GROUPS.map((group) => group.id).join(', ')}`,
  ].join('\n');
}

function fail(message) {
  process.stderr.write(`audit: ${message}\n`);
  process.exit(2);
}

function parseArgs(argv) {
  const options = {
    dist: 'dist',
    config: 'src/config/site.config.ts',
    out: '.tmp/qa-audit.json',
    groups: null,
    allowPending: false,
    verbose: false,
    jsonOnly: false,
    list: false,
    help: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = () => {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith('-')) {
        fail(`missing value for ${arg}`);
      }
      index += 1;
      return value;
    };
    switch (arg) {
      case '--dist':
        options.dist = next();
        break;
      case '--config':
        options.config = next();
        break;
      case '--out':
        options.out = next();
        break;
      case '--groups':
        options.groups = next()
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean);
        break;
      case '--allow-pending':
        options.allowPending = true;
        break;
      case '--verbose':
        options.verbose = true;
        break;
      case '--json-only':
        options.jsonOnly = true;
        break;
      case '--list':
        options.list = true;
        break;
      case '-h':
      case '--help':
        options.help = true;
        break;
      default:
        fail(`unknown argument: ${arg}`);
    }
  }
  return options;
}

/* ------------------------------------------------------------------ */
/* Site config switch reader                                          */
/* ------------------------------------------------------------------ */

/**
 * Remove `//` and block comments while respecting string literals, so that
 * switch values only come from live object entries (site.config.ts documents
 * the giscus/waline options with commented-out fields).
 */
function stripComments(source) {
  let out = '';
  let quote = null;
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (quote) {
      out += char;
      if (char === '\\') {
        out += next ?? '';
        index += 1;
      } else if (char === quote) {
        quote = null;
      }
      continue;
    }
    if (char === '/' && next === '/') {
      while (index < source.length && source[index] !== '\n') {
        index += 1;
      }
      out += '\n';
      continue;
    }
    if (char === '/' && next === '*') {
      index += 2;
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        if (source[index] === '\n') {
          out += '\n';
        }
        index += 1;
      }
      index += 1;
      continue;
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char;
    }
    out += char;
  }
  return out;
}

/** Return the `{...}` body of the first `<key>: {` occurrence, comments stripped. */
function readBlock(source, key) {
  const pattern = new RegExp(`(?:^|[\\s,{])${key}\\s*:\\s*\\{`, 'm');
  const match = pattern.exec(source);
  if (!match) {
    return null;
  }
  const start = match.index + match[0].length - 1;
  let depth = 0;
  let quote = null;
  for (let index = start; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (char === '\\') {
        index += 1;
      } else if (char === quote) {
        quote = null;
      }
      continue;
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char;
      continue;
    }
    if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(start + 1, index);
      }
    }
  }
  return null;
}

/** Read a scalar field (`'str'`, `"str"`, `true`, `false`, number) from a block. */
function readScalar(block, key) {
  if (!block) {
    return null;
  }
  const pattern = new RegExp(`(?:^|[\\s,{])${key}\\s*:\\s*('(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*"|true|false|-?\\d+(?:\\.\\d+)?)`);
  const match = pattern.exec(block);
  if (!match) {
    return null;
  }
  const raw = match[1];
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  if (/^-?\d+(?:\.\d+)?$/.test(raw)) {
    return Number(raw);
  }
  return raw.slice(1, -1).replace(/\\(.)/g, '$1');
}

/**
 * Read every switch the audit depends on from site.config.ts.
 * Returns `{ ok, error?, value? }` — a missing/unreadable config never crashes
 * the run, it turns the affected checks pending instead.
 */
function readConfig(configPath) {
  const absolute = path.resolve(ROOT, configPath);
  if (!fs.existsSync(absolute)) {
    return { ok: false, error: `site config not found: ${configPath}` };
  }
  try {
    const source = stripComments(fs.readFileSync(absolute, 'utf8'));
    const site = readBlock(source, 'site');
    const math = readBlock(source, 'math');
    const comments = readBlock(source, 'comments');
    const seo = readBlock(source, 'seo');
    const i18n = readBlock(source, 'i18n');

    const languages = [];
    for (const match of (i18n ?? '').matchAll(/code\s*:\s*['"]([^'"]+)['"]/g)) {
      languages.push(match[1]);
    }

    const value = {
      siteUrl: readScalar(site, 'url'),
      siteLang: readScalar(site, 'lang'),
      math: {
        enabled: readScalar(math, 'enabled'),
        engine: readScalar(math, 'engine'),
      },
      comments: {
        provider: readScalar(comments, 'provider'),
      },
      seo: {
        sitemap: readScalar(seo, 'sitemap'),
        feed: readScalar(seo, 'feed'),
        feedMaxItems: readScalar(seo, 'feedMaxItems'),
      },
      languages,
    };
    return { ok: true, value, path: configPath };
  } catch (error) {
    return { ok: false, error: `cannot parse ${configPath}: ${error.message}` };
  }
}

/* ------------------------------------------------------------------ */
/* Filesystem helpers                                                 */
/* ------------------------------------------------------------------ */

/** Walk a directory recursively; returns POSIX-relative paths with size/ext. */
function walk(directory) {
  const files = [];
  const visit = (absolute, prefix) => {
    const entries = fs.readdirSync(absolute, { withFileTypes: true });
    for (const entry of entries) {
      const childAbsolute = path.join(absolute, entry.name);
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        visit(childAbsolute, rel);
      } else if (entry.isFile()) {
        const stat = fs.statSync(childAbsolute);
        files.push({
          abs: childAbsolute,
          rel,
          size: stat.size,
          ext: path.extname(entry.name).toLowerCase(),
        });
      }
    }
  };
  visit(directory, '');
  return files;
}

/** Page URL for a built HTML file: index.html -> directory URL. */
function pageUrl(rel) {
  const clean = rel.replace(/\\/g, '/');
  if (clean === 'index.html') {
    return '/';
  }
  if (clean.endsWith('/index.html')) {
    return `/${clean.slice(0, -'index.html'.length)}`;
  }
  return `/${clean}`;
}

/** Normalize a URL path for set comparison (decoded, trailing slash on dirs). */
function normalizeUrlPath(value) {
  let pathname = value;
  try {
    pathname = new URL(value).pathname;
  } catch {
    // already a path
  }
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    // keep the encoded form when it is malformed
  }
  if (!pathname.startsWith('/')) {
    pathname = `/${pathname}`;
  }
  if (pathname !== '/' && !pathname.endsWith('/') && !pathname.includes('.')) {
    pathname = `${pathname}/`;
  }
  return pathname;
}

/** Count marker occurrences across text artifacts and remember the files. */
function countMarkers(files, pattern) {
  const perFile = [];
  let total = 0;
  for (const file of files) {
    if (!TEXT_EXT.has(file.ext) || file.size > 8 * 1024 * 1024) {
      continue;
    }
    const text = fs.readFileSync(file.abs, 'utf8');
    const matches = text.match(new RegExp(pattern, 'gi'));
    const count = matches ? matches.length : 0;
    if (count > 0) {
      total += count;
      perFile.push({ file: file.rel, count });
    }
  }
  perFile.sort((a, b) => b.count - a.count);
  return { total, files: perFile };
}

/** Article pages: /posts/<slug>/ plus /<lang>/posts/<slug>/ for extra languages. */
function detectArticlePages(htmlFiles, languages) {
  const extraCodes = new Set(languages.slice(1));
  const pages = new Set();
  for (const file of htmlFiles) {
    const segments = file.rel.split('/');
    if (segments[segments.length - 1] !== 'index.html') {
      continue;
    }
    const dirs = segments.slice(0, -1);
    if (dirs.length === 2 && dirs[0] === 'posts') {
      pages.add(`/posts/${dirs[1]}/`);
    } else if (dirs.length === 3 && dirs[0] !== 'posts' && dirs[1] === 'posts' && extraCodes.has(dirs[0])) {
      // Optional per-post translations live at /<lang>/posts/<slug>/.
      pages.add(`/${dirs[0]}/posts/${dirs[2]}/`);
    }
  }
  return [...pages].sort();
}

/* ------------------------------------------------------------------ */
/* Check plumbing                                                     */
/* ------------------------------------------------------------------ */

function pass(id, title, detail, evidence) {
  return { id, title, status: 'pass', detail, evidence };
}

function failCheck(id, title, detail, evidence) {
  return { id, title, status: 'fail', detail, evidence };
}

function pending(id, title, detail) {
  return { id, title, status: 'pending', detail };
}

function skip(id, title, detail) {
  return { id, title, status: 'skip', detail };
}

/* ------------------------------------------------------------------ */
/* Group: switch                                                      */
/* ------------------------------------------------------------------ */

function runSwitchChecks(context) {
  const { config, files } = context;
  if (!config.ok) {
    return [pending('switch.config', 'switch values readable', config.error)];
  }
  const checks = [];
  const { math, comments, seo } = config.value;

  if (math.enabled === false) {
    const mathMarkers = countMarkers(files, 'katex|mathjax|mjx|language-math');
    const fonts = files.filter((file) => /katex.*\.(woff2?|ttf)$/i.test(file.rel));
    const detail = `${mathMarkers.total} marker(s) in ${mathMarkers.files.length} file(s), ${fonts.length} KaTeX font file(s)`;
    checks.push(
      mathMarkers.total === 0 && fonts.length === 0
        ? pass('switch.math-off', 'math.enabled=false leaves no math artifacts', detail, mathMarkers.files.slice(0, 8))
        : failCheck(
            'switch.math-off',
            'math.enabled=false leaves no math artifacts',
            detail,
            {
              markers: mathMarkers.files.slice(0, 8),
              fonts: fonts.map((file) => file.rel).slice(0, 8),
            },
          ),
    );
  } else {
    checks.push(
      skip(
        'switch.math-off',
        'math.enabled=false leaves no math artifacts',
        `math.enabled=${String(math.enabled)} (engine=${String(math.engine)}) — switch not exercised`,
      ),
    );
  }

  if (comments.provider === 'none') {
    const markers = countMarkers(files, 'giscus|waline|post-comments');
    checks.push(
      markers.total === 0
        ? pass('switch.comments-none', 'comments.provider=none leaves no comment DOM', '0 marker(s)')
        : failCheck('switch.comments-none', 'comments.provider=none leaves no comment DOM', `${markers.total} marker(s) in ${markers.files.length} file(s)`, markers.files.slice(0, 8)),
    );
  } else {
    checks.push(
      skip(
        'switch.comments-none',
        'comments.provider=none leaves no comment DOM',
        `comments.provider=${String(comments.provider)} — switch not exercised`,
      ),
    );
  }

  if (seo.feed === false) {
    const feedFile = context.fileByRel.get('rss.xml');
    const alternates = context.htmlFiles.map((file) => ({
      page: pageUrl(file.rel),
      count: (context.readText(file) ?? '').match(/<link[^>]*rel=["']alternate["'][^>]*application\/rss\+xml/gi)?.length ?? 0,
    }));
    const alternatePages = alternates.filter((entry) => entry.count > 0);
    checks.push(
      !feedFile && alternatePages.length === 0
        ? pass('switch.feed-off', 'seo.feed=false drops rss.xml and head alternates', 'no rss.xml, 0 alternate links')
        : failCheck('switch.feed-off', 'seo.feed=false drops rss.xml and head alternates', `rss.xml=${feedFile ? 'present' : 'absent'}, ${alternatePages.length} page(s) with feed alternate`, alternatePages.slice(0, 8)),
    );
  } else {
    checks.push(
      skip(
        'switch.feed-off',
        'seo.feed=false drops rss.xml and head alternates',
        `seo.feed=${String(seo.feed)} — switch not exercised`,
      ),
    );
  }

  return checks;
}

/* ------------------------------------------------------------------ */
/* Group: search                                                      */
/* ------------------------------------------------------------------ */

function runSearchChecks(context) {
  const { config, articlePages } = context;
  const file = context.fileByRel.get('search-index.json');
  if (!file) {
    return [pending('search.exists', 'dist/search-index.json exists', 'file missing (search feature not built yet?)')];
  }
  const checks = [];
  let entries;
  try {
    entries = JSON.parse(fs.readFileSync(file.abs, 'utf8'));
  } catch (error) {
    return [failCheck('search.exists', 'dist/search-index.json is valid JSON', `JSON.parse failed: ${error.message}`)];
  }
  if (!Array.isArray(entries)) {
    return [failCheck('search.exists', 'dist/search-index.json is a JSON array', `got ${typeof entries}`)];
  }

  checks.push(
    pass('search.exists', 'dist/search-index.json is a JSON array', `${entries.length} entry(ies)`),
  );

  const expected = config.ok ? articlePages.length : null;
  if (expected === null) {
    checks.push(pending('search.count', 'entry count matches article pages', 'site config unavailable'));
  } else {
    checks.push(
      entries.length === expected
        ? pass('search.count', 'entry count matches article pages', `${entries.length} entries = ${expected} article pages`)
        : failCheck('search.count', 'entry count matches article pages', `${entries.length} entries vs ${expected} article pages`),
    );
  }

  const required = {
    url: (value) => typeof value === 'string' && value.startsWith('/'),
    title: (value) => typeof value === 'string' && value.trim().length > 0,
    description: (value) => typeof value === 'string',
    tags: (value) => Array.isArray(value) && value.every((tag) => typeof tag === 'string'),
    category: (value) => typeof value === 'string',
    date: (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value),
    headings: (value) => Array.isArray(value) && value.every((heading) => typeof heading === 'string'),
    lang: (value) => typeof value === 'string' && value.length > 0,
  };
  const problems = [];
  entries.forEach((entry, index) => {
    for (const [field, isValid] of Object.entries(required)) {
      if (!isValid(entry[field])) {
        problems.push(`#${index} ${entry.url ?? '(no url)'}: field "${field}" invalid (${JSON.stringify(entry[field])})`);
      }
    }
  });
  checks.push(
    problems.length === 0
      ? pass('search.fields', 'every entry has url/title/description/tags/category/date/headings/lang', `${Object.keys(required).length} fields × ${entries.length} entries`)
      : failCheck('search.fields', 'every entry has url/title/description/tags/category/date/headings/lang', `${problems.length} problem(s)`, problems.slice(0, 10)),
  );

  const indexed = new Set(entries.map((entry) => normalizeUrlPath(String(entry.url ?? ''))));
  const articleSet = new Set(articlePages.map(normalizeUrlPath));
  const missing = [...articleSet].filter((page) => !indexed.has(page));
  const extra = [...indexed].filter((page) => !articleSet.has(page));
  checks.push(
    missing.length === 0 && extra.length === 0
      ? pass('search.urls', 'indexed URLs match built article pages', `${indexed.size} unique URL(s)`)
      : failCheck('search.urls', 'indexed URLs match built article pages', `${missing.length} missing, ${extra.length} extra`, { missing: missing.slice(0, 10), extra: extra.slice(0, 10) }),
  );

  if (config.ok && config.value.languages.length > 0) {
    const allowed = new Set(config.value.languages);
    const unknown = entries
      .filter((entry) => typeof entry.lang === 'string' && !allowed.has(entry.lang))
      .map((entry) => `${entry.url} -> ${entry.lang}`);
    checks.push(
      unknown.length === 0
        ? pass('search.lang', 'entry lang values are configured languages', [...allowed].join(', '))
        : failCheck('search.lang', 'entry lang values are configured languages', `${unknown.length} unknown`, unknown.slice(0, 10)),
    );
  } else {
    checks.push(skip('search.lang', 'entry lang values are configured languages', 'site config unavailable'));
  }

  return checks;
}

/* ------------------------------------------------------------------ */
/* Group: rss                                                         */
/* ------------------------------------------------------------------ */

const RFC_822 = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} (GMT|UTC|[+-]\d{4})$/;

function runRssChecks(context) {
  const { config } = context;
  if (!config.ok) {
    return [pending('rss.config', 'feed switches readable', config.error)];
  }
  const { seo, siteUrl } = config.value;
  if (seo.feed === false) {
    return [skip('rss.exists', 'dist/rss.xml exists when seo.feed=true', 'seo.feed=false — covered by switch.feed-off')];
  }
  const file = context.fileByRel.get('rss.xml');
  if (!file) {
    return [pending('rss.exists', 'dist/rss.xml exists when seo.feed=true', 'file missing')];
  }
  const xml = fs.readFileSync(file.abs, 'utf8');
  const checks = [];
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((match) => match[1]);
  checks.push(pass('rss.exists', 'dist/rss.xml exists when seo.feed=true', `${items.length} <item> block(s)`));

  const feedMaxItems = typeof seo.feedMaxItems === 'number' ? seo.feedMaxItems : 20;
  const expected = Math.min(feedMaxItems, context.articlePages.length);
  checks.push(
    items.length === expected
      ? pass('rss.count', 'item count equals min(feedMaxItems, article pages)', `${items.length} = min(${feedMaxItems}, ${context.articlePages.length})`)
      : failCheck('rss.count', 'item count equals min(feedMaxItems, article pages)', `${items.length} != min(${feedMaxItems}, ${context.articlePages.length})`),
  );

  const channel = /<channel>([\s\S]*?)<item>/.exec(xml);
  const channelXml = channel ? channel[1] : '';
  const channelFields = ['title', 'link', 'description', 'language'].filter(
    (field) => !new RegExp(`<${field}(?:\\s[^>]*)?>[^<]+</${field}>`).test(channelXml),
  );
  checks.push(
    channelFields.length === 0
      ? pass('rss.channel', 'channel exposes title/link/description/language', 'all present')
      : failCheck('rss.channel', 'channel exposes title/link/description/language', `missing: ${channelFields.join(', ')}`),
  );

  const badDates = [];
  const dates = [];
  for (const item of items) {
    const title = /<title>([^<]*)<\/title>/.exec(item)?.[1] ?? '(untitled)';
    const pubDate = /<pubDate>([^<]*)<\/pubDate>/.exec(item)?.[1] ?? '';
    if (!RFC_822.test(pubDate) || Number.isNaN(Date.parse(pubDate))) {
      badDates.push(`${title}: ${JSON.stringify(pubDate)}`);
    } else {
      dates.push(Date.parse(pubDate));
    }
  }
  checks.push(
    badDates.length === 0 && items.length > 0
      ? pass('rss.dates', 'every pubDate is RFC 822', `${dates.length} date(s), first ${new Date(dates[0]).toISOString()}`)
      : failCheck('rss.dates', 'every pubDate is RFC 822', `${badDates.length} invalid`, badDates.slice(0, 10)),
  );

  const unordered = dates.filter((value, index) => index > 0 && value > dates[index - 1]);
  checks.push(
    unordered.length === 0
      ? pass('rss.order', 'items are newest first', 'non-increasing pubDate order')
      : failCheck('rss.order', 'items are newest first', `${unordered.length} out-of-order item(s)`),
  );

  const badLinks = items
    .map((item) => /<link>([^<]*)<\/link>/.exec(item)?.[1] ?? '')
    .filter((link) => !/^https?:\/\//.test(link) || (siteUrl && !link.startsWith(siteUrl)));
  const missingGuid = items.filter((item) => !/<guid[^>]*>[^<]+<\/guid>/.test(item)).length;
  checks.push(
    badLinks.length === 0 && missingGuid === 0
      ? pass('rss.items', 'item links are absolute and guids present', `${items.length} item(s)`)
      : failCheck('rss.items', 'item links are absolute and guids present', `${badLinks.length} bad link(s), ${missingGuid} missing guid(s)`, badLinks.slice(0, 10)),
  );

  return checks;
}

/* ------------------------------------------------------------------ */
/* Group: robots                                                      */
/* ------------------------------------------------------------------ */

function runRobotsChecks(context) {
  const { config } = context;
  if (!config.ok) {
    return [pending('robots.config', 'seo switches readable', config.error)];
  }
  const { seo, siteUrl } = config.value;
  const file = context.fileByRel.get('robots.txt');
  if (!file) {
    return [failCheck('robots.exists', 'dist/robots.txt exists', 'file missing')];
  }
  const text = fs.readFileSync(file.abs, 'utf8');
  const checks = [
    pass('robots.exists', 'dist/robots.txt exists', `${text.trim().split(/\r?\n/).length} line(s)`),
  ];
  const sitemapLine = /^Sitemap:\s*(\S+)\s*$/im.exec(text);
  const expectedSitemap = siteUrl ? `${siteUrl.replace(/\/$/, '')}/sitemap-index.xml` : null;
  if (seo.sitemap === false) {
    checks.push(
      sitemapLine
        ? failCheck('robots.sitemap', 'no Sitemap line when seo.sitemap=false', `found: ${sitemapLine[1]}`)
        : pass('robots.sitemap', 'no Sitemap line when seo.sitemap=false', 'absent as configured'),
    );
  } else if (!sitemapLine) {
    checks.push(failCheck('robots.sitemap', 'Sitemap line present when seo.sitemap=true', 'no Sitemap line'));
  } else if (expectedSitemap && sitemapLine[1] !== expectedSitemap) {
    checks.push(
      failCheck('robots.sitemap', 'Sitemap line present when seo.sitemap=true', `expected ${expectedSitemap}, found ${sitemapLine[1]}`),
    );
  } else {
    checks.push(pass('robots.sitemap', 'Sitemap line present when seo.sitemap=true', sitemapLine[1]));
  }
  return checks;
}

/* ------------------------------------------------------------------ */
/* Group: sitemap                                                     */
/* ------------------------------------------------------------------ */

function runSitemapChecks(context) {
  const { config } = context;
  if (!config.ok) {
    return [pending('sitemap.config', 'seo switches readable', config.error)];
  }
  const { seo, siteUrl } = config.value;
  const sitemapFiles = context.files.filter((file) => /^sitemap[^/]*\.xml$/.test(file.rel));
  if (seo.sitemap === false) {
    return [
      sitemapFiles.length === 0
        ? pass('sitemap.off', 'seo.sitemap=false drops sitemap files', 'no sitemap*.xml')
        : failCheck('sitemap.off', 'seo.sitemap=false drops sitemap files', `found ${sitemapFiles.map((file) => file.rel).join(', ')}`),
    ];
  }
  if (sitemapFiles.length === 0) {
    return [pending('sitemap.exists', 'sitemap files exist when seo.sitemap=true', 'no sitemap*.xml')];
  }
  const checks = [
    pass('sitemap.exists', 'sitemap files exist when seo.sitemap=true', sitemapFiles.map((file) => file.rel).join(', ')),
  ];

  const locs = [];
  for (const file of sitemapFiles) {
    const xml = fs.readFileSync(file.abs, 'utf8');
    for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      locs.push({ sitemap: file.rel, loc: match[1].trim() });
    }
  }
  const pageLocs = locs.filter((entry) => !entry.loc.endsWith('.xml') || !/sitemap/i.test(entry.loc));
  const badAbsolute = pageLocs.filter(
    (entry) => !/^https?:\/\//.test(entry.loc) || (siteUrl && !entry.loc.startsWith(siteUrl)),
  );
  checks.push(
    badAbsolute.length === 0
      ? pass('sitemap.absolute', 'every <loc> is an absolute URL on the configured site', `${pageLocs.length} URL(s)`)
      : failCheck('sitemap.absolute', 'every <loc> is an absolute URL on the configured site', `${badAbsolute.length} bad URL(s)`, badAbsolute.slice(0, 10)),
  );

  const forbidden = [/\/404(?:\.html)?\/?$/i, /\/search-index(?:\.json)?\/?$/i, /\/rss\.xml\/?$/i, /\/robots\.txt\/?$/i, /\/sitemap[^/]*\.xml\/?$/i];
  const offenders = pageLocs.filter((entry) => forbidden.some((pattern) => pattern.test(normalizeUrlPath(entry.loc))));
  checks.push(
    offenders.length === 0
      ? pass('sitemap.exclusions', 'sitemap excludes 404 / search-index / rss.xml / robots.txt', 'none present')
      : failCheck('sitemap.exclusions', 'sitemap excludes 404 / search-index / rss.xml / robots.txt', `${offenders.length} offender(s)`, offenders.slice(0, 10)),
  );

  const sitemapPaths = new Set(pageLocs.map((entry) => normalizeUrlPath(entry.loc)));
  const articleSet = new Set(context.articlePages.map(normalizeUrlPath));
  const pageSet = new Set([
    ...context.htmlFiles
      .map((file) => normalizeUrlPath(pageUrl(file.rel)))
      .filter((url) => url !== '/404.html' && !articleSet.has(url)),
    ...articleSet,
  ]);
  const missing = [...sitemapPaths].filter((url) => !pageSet.has(url));
  checks.push(
    missing.length === 0
      ? pass('sitemap.built', 'every sitemap URL maps to a built page', `${sitemapPaths.size} URL(s)`)
      : failCheck('sitemap.built', 'every sitemap URL maps to a built page', `${missing.length} sitemap URL(s) without a page`, missing.slice(0, 10)),
  );

  const absent = [...pageSet].filter((url) => !sitemapPaths.has(url));
  checks.push(
    absent.length === 0
      ? pass('sitemap.coverage', 'every indexable built page is in the sitemap', `${pageSet.size} page(s) covered`)
      : failCheck('sitemap.coverage', 'every indexable built page is in the sitemap', `${absent.length} page(s) missing from sitemap`, absent.slice(0, 10)),
  );

  return checks;
}

/* ------------------------------------------------------------------ */
/* Group: jsonld                                                      */
/* ------------------------------------------------------------------ */

function runJsonLdChecks(context) {
  const blocks = new Map();
  const problems = [];
  for (const file of context.htmlFiles) {
    const html = context.readText(file) ?? '';
    const matches = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    blocks.set(file.rel, matches.length);
    if (matches.length === 0) {
      problems.push(`${pageUrl(file.rel)}: no JSON-LD block`);
      continue;
    }
    matches.forEach((match, index) => {
      try {
        const parsed = JSON.parse(match[1]);
        const valid = Array.isArray(parsed)
          ? parsed.every((item) => item && typeof item === 'object' && '@context' in item)
          : parsed && typeof parsed === 'object' && '@context' in parsed;
        if (!valid) {
          problems.push(`${pageUrl(file.rel)} block ${index + 1}: missing @context`);
        }
      } catch (error) {
        problems.push(`${pageUrl(file.rel)} block ${index + 1}: ${error.message}`);
      }
    });
  }
  const counts = {};
  for (const count of blocks.values()) {
    counts[count] = (counts[count] ?? 0) + 1;
  }
  return [
    problems.length === 0
      ? pass('jsonld.valid', 'every page has >= 1 parseable JSON-LD block', `${blocks.size} page(s), block counts ${JSON.stringify(counts)}`)
      : failCheck('jsonld.valid', 'every page has >= 1 parseable JSON-LD block', `${problems.length} problem(s)`, problems.slice(0, 12)),
  ];
}

/* ------------------------------------------------------------------ */
/* Group: structure                                                   */
/* ------------------------------------------------------------------ */

/** All CSS text the build ships: external files plus inline <style> blocks. */
function collectCss(context) {
  const sources = [];
  for (const file of context.files) {
    if (file.ext === '.css' && !file.rel.startsWith('images/')) {
      sources.push({ source: file.rel, text: fs.readFileSync(file.abs, 'utf8') });
    }
  }
  for (const file of context.htmlFiles) {
    const html = context.readText(file) ?? '';
    let index = 0;
    for (const match of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
      index += 1;
      sources.push({ source: `${file.rel}#style-${index}`, text: match[1] });
    }
  }
  return sources;
}

/** Innermost CSS rules whose declaration block sets will-change. */
function findWillChangeRules(sources) {
  const rules = [];
  for (const { source, text } of sources) {
    const pattern = /([^{}]*)\{([^{}]*)\}/g;
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const selector = match[1].trim().replace(/\s+/g, ' ');
      const body = match[2];
      if (!/will-change\s*:/i.test(body)) {
        continue;
      }
      const values = [...body.matchAll(/will-change\s*:\s*([^;}]+)/gi)].map((entry) => entry[1].trim());
      const meaningful = values.filter((value) => !/^(auto|initial|unset|inherit)$/i.test(value));
      if (meaningful.length === 0) {
        continue;
      }
      const dynamic = /:(hover|focus|focus-visible|focus-within|active|target)\b|:has\(/.test(selector);
      rules.push({ source, selector: selector.slice(-160), values: meaningful, dynamic });
    }
  }
  return rules;
}

function runStructureChecks(context) {
  const css = collectCss(context);
  if (css.length === 0) {
    return [pending('structure.css', 'dist ships CSS', 'no stylesheet or <style> found')];
  }
  const joined = css.map((entry) => entry.text).join('\n');
  const prefixed = (joined.match(/-webkit-backdrop-filter\s*:/g) ?? []).length;
  const standard = (joined.match(/(?<!-webkit-)backdrop-filter\s*:/g) ?? []).length;
  const checks = [];

  checks.push(
    standard > 0 && !(prefixed > 0 && standard === 0)
      ? pass('structure.backdrop', 'standard backdrop-filter shipped (not -webkit-only)', `${standard} standard, ${prefixed} prefixed declaration(s)`)
      : failCheck('structure.backdrop', 'standard backdrop-filter shipped (not -webkit-only)', `${standard} standard, ${prefixed} prefixed declaration(s)`),
  );

  const viewTransitions = (joined.match(/@view-transition/g) ?? []).length;
  checks.push(
    viewTransitions > 0
      ? pass('structure.view-transition', '@view-transition rule present', `${viewTransitions} rule(s)`)
      : failCheck('structure.view-transition', '@view-transition rule present', 'not found in shipped CSS'),
  );

  const acrylic = (joined.match(/\[data-acrylic-surface\]/g) ?? []).length;
  checks.push(
    acrylic > 0
      ? pass('structure.acrylic', '[data-acrylic-surface] material hook present', `${acrylic} occurrence(s)`)
      : failCheck('structure.acrylic', '[data-acrylic-surface] material hook present', 'not found in shipped CSS'),
  );

  const willChange = findWillChangeRules(css);
  const staticRules = willChange.filter((rule) => !rule.dynamic);
  const inlineStyles = [];
  for (const file of context.htmlFiles) {
    const html = context.readText(file) ?? '';
    for (const match of html.matchAll(/style=["'][^"']*will-change\s*:[^"']*["']/gi)) {
      inlineStyles.push({ page: pageUrl(file.rel), snippet: match[0].slice(0, 120) });
    }
  }
  checks.push(
    staticRules.length === 0 && inlineStyles.length === 0
      ? pass('structure.will-change', 'no static will-change in shipped CSS or inline styles', `${willChange.length} state-scoped rule(s) allowed`)
      : failCheck(
          'structure.will-change',
          'no static will-change in shipped CSS or inline styles',
          `${staticRules.length} static rule(s), ${inlineStyles.length} inline style(s)`,
          { rules: staticRules.slice(0, 10), inline: inlineStyles.slice(0, 10) },
        ),
  );

  return checks;
}

/* ------------------------------------------------------------------ */
/* Group: h1                                                          */
/* ------------------------------------------------------------------ */

function runH1Checks(context) {
  const offenders = [];
  const distribution = {};
  for (const file of context.htmlFiles) {
    const html = context.readText(file) ?? '';
    const count = (html.match(/<h1[\s>]/gi) ?? []).length;
    distribution[count] = (distribution[count] ?? 0) + 1;
    if (count !== 1) {
      offenders.push(`${pageUrl(file.rel)}: ${count} <h1>`);
    }
  }
  return [
    offenders.length === 0
      ? pass('h1.unique', 'exactly one <h1> per page', `${context.htmlFiles.length} page(s), counts ${JSON.stringify(distribution)}`)
      : failCheck('h1.unique', 'exactly one <h1> per page', `${offenders.length} page(s) with != 1 <h1>`, offenders.slice(0, 12)),
  ];
}

/* ------------------------------------------------------------------ */
/* Report                                                             */
/* ------------------------------------------------------------------ */

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(`${usage()}\n`);
    return;
  }
  if (options.list) {
    process.stdout.write(`${GROUPS.map((group) => `${group.id}\t${group.title}`).join('\n')}\n`);
    return;
  }

  const distDir = path.resolve(ROOT, options.dist);
  if (!fs.existsSync(distDir) || !fs.statSync(distDir).isDirectory()) {
    fail(`build output not found: ${options.dist} (run "npm run build" first)`);
  }

  const files = walk(distDir);
  const htmlFiles = files.filter((file) => file.ext === '.html' || file.ext === '.htm');
  const config = readConfig(options.config);
  const languages = config.ok ? config.value.languages : [];
  const articlePages = detectArticlePages(htmlFiles, languages);
  const textCache = new Map();
  const context = {
    distDir,
    files,
    htmlFiles,
    articlePages,
    config,
    fileByRel: new Map(files.map((file) => [file.rel, file])),
    readText(file) {
      if (!textCache.has(file.abs)) {
        textCache.set(file.abs, fs.readFileSync(file.abs, 'utf8'));
      }
      return textCache.get(file.abs);
    },
  };

  const selected = options.groups
    ? GROUPS.filter((group) => options.groups.includes(group.id))
    : GROUPS;
  const unknown = options.groups
    ? options.groups.filter((id) => !GROUPS.some((group) => group.id === id))
    : [];
  if (unknown.length > 0) {
    fail(`unknown group(s): ${unknown.join(', ')} (known: ${GROUPS.map((group) => group.id).join(', ')})`);
  }

  const report = {
    generatedAt: new Date().toISOString(),
    dist: path.relative(ROOT, distDir).replace(/\\/g, '/') || '.',
    config: config.ok
      ? { path: config.path, ...config.value }
      : { path: options.config, error: config.error },
    allowPending: options.allowPending,
    totals: { pages: htmlFiles.length, articlePages: articlePages.length },
    summary: {},
    groups: [],
  };

  const counts = { pass: 0, fail: 0, pending: 0, skip: 0 };
  for (const group of selected) {
    let checks;
    try {
      checks = group.run(context);
    } catch (error) {
      checks = [failCheck(`${group.id}.error`, `${group.title} completed`, error.stack ?? String(error))];
    }
    for (const check of checks) {
      counts[check.status] = (counts[check.status] ?? 0) + 1;
    }
    report.groups.push({ id: group.id, title: group.title, checks });
    if (!options.jsonOnly) {
      process.stdout.write(`\n${group.id} — ${group.title}\n`);
      for (const check of checks) {
        const label = { pass: 'PASS', fail: 'FAIL', pending: 'PEND', skip: 'SKIP' }[check.status];
        process.stdout.write(`  [${label}] ${check.title} — ${check.detail ?? ''}\n`);
        if (options.verbose && check.evidence !== undefined) {
          process.stdout.write(`         ${JSON.stringify(check.evidence)}\n`);
        }
      }
    }
  }

  const fatal = counts.fail + (options.allowPending ? 0 : counts.pending);
  report.summary = { ...counts, fatal, ok: fatal === 0 };

  const outPath = path.resolve(ROOT, options.out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  if (!options.jsonOnly) {
    const configLine = config.ok
      ? `math=${String(config.value.math.enabled)}(${String(config.value.math.engine)}) comments=${String(config.value.comments.provider)} feed=${String(config.value.seo.feed)} sitemap=${String(config.value.seo.sitemap)} languages=${config.value.languages.join(',') || '-'}`
      : `config unreadable: ${config.error}`;
    process.stdout.write(`\nYoru QA audit — ${report.dist} · ${htmlFiles.length} page(s) · ${articlePages.length} article page(s)\n`);
    process.stdout.write(`config: ${configLine}\n`);
    process.stdout.write(
      `result: ${counts.pass} passed, ${counts.fail} failed, ${counts.pending} pending` +
        `${options.allowPending ? ' (ignored)' : ''}, ${counts.skip} skipped — ${fatal === 0 ? 'OK' : 'FAILED'}\n`,
    );
    process.stdout.write(`report: ${path.relative(ROOT, outPath).replace(/\\/g, '/')}\n`);
  }

  process.exitCode = fatal === 0 ? 0 : 1;
}

main();
