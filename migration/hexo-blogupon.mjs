// migration/hexo-blogupon.mjs — import the Hexo blog at Desktop/blogupon into Yoru.
// Reads only source content; never writes back to the Hexo repository or its metadata.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';

const SOURCE = process.argv[2] ?? 'C:/Users/ixa/Desktop/blogupon/source';
const POSTS_SRC = join(SOURCE, '_posts');
const IMAG_SRC = join(SOURCE, 'imag');
const POSTS_OUT = 'src/content/posts/blogupon';
const IMAGES_OUT = 'public/images/blogupon';
const ABOUT_OUT = 'src/content/pages/blogupon-about';

/** Hexo file → URL slug. Duplicate drafts and non-.md files are skipped. */
const SLUGS = {
  '2026-4-23随笔.md': '2026-04-23-suibi',
  '“2026-4-14生活随笔”.md': '2026-04-14-suibi',
  '关于Valine评论无法使用的解决方案.md': 'valine-fix',
  '关于在手机上部署并维护hexo博客的心得.md': 'hexo-on-phone',
  '在Windows环境下出现打开应用只有报错音效无弹窗的假死状态解决方案.md': 'windows-wmi-hang',
};

const SKIP = new Set([
  '2026-4-23.md', // duplicate of 2026-4-23随笔.md with broken relative image paths
  'Valine.mda',
]);

function parseScalar(value) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1);
  }
  return trimmed.replace(/^[“”"']+|[“”"']+$/g, '').trim();
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { data: {}, body: raw };
  const lines = match[1].split(/\r?\n/);
  const data = {};
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const keyValue = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!keyValue) continue;
    const key = keyValue[1];
    const value = keyValue[2];
    if (value === '' || value === '>-' || value === '|' || value === '>' || value === '|-') {
      const items = [];
      let j = i + 1;
      while (j < lines.length && /^\s+/.test(lines[j])) {
        const item = lines[j].match(/^\s*-\s*(.*)$/);
        if (item) items.push(parseScalar(item[1]));
        else if (lines[j].trim()) items.push(parseScalar(lines[j]));
        j += 1;
      }
      data[key] = items.length ? items : '';
      i = j - 1;
    } else {
      data[key] = parseScalar(value);
    }
  }
  return { data, body: raw.slice(match[0].length) };
}

function stripMarkdown(text) {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~`>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function describe(body) {
  for (const line of body.split(/\r?\n/)) {
    const plain = stripMarkdown(line);
    if (plain.length >= 20) return plain.slice(0, 96).trim() + (plain.length > 96 ? '…' : '');
  }
  return stripMarkdown(body).slice(0, 96) || '迁移自 Hexo 博客的旧文。';
}

function transformBody(body, sourceName) {
  let next = body.replace(/\r\n/g, '\n');
  next = next.replace(/^.*@\[TOC\].*$/gm, '');
  next = next.replace(/^#{1,6} \[\]\([^)]*\)/gm, (line) => line.replace(/ \[\]\([^)]*\)/, ' '));

  next = next.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt, src) => {
    if (/^[A-Za-z]:[\\/]/.test(src) || src.includes('：//') || /^C:\\/.test(src)) return '';
    return match.replace(src, src.replace(/^\/imag\//, '/images/blogupon/'));
  });

  next = next.replace(/<div class="mdui-note[^"]*">\s*([\s\S]*?)\s*<\/div>/g, (_m, inner) => {
    return inner
      .trim()
      .split(/\n+/)
      .map((line) => `> ${line.trim()}`)
      .join('\n');
  });

  next = next.replace(/\n{3,}/g, '\n\n').trim();
  return `${next}\n`;
}

function firstLocalImage(body) {
  const match = body.match(/!\[[^\]]*\]\((\/images\/blogupon\/[^)]+)\)/);
  return match ? match[1] : null;
}

function yamlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function main() {
  mkdirSync(POSTS_OUT, { recursive: true });
  mkdirSync(IMAGES_OUT, { recursive: true });

  const copied = new Set();
  const files = readdirSync(POSTS_SRC).filter((name) => statSync(join(POSTS_SRC, name)).isFile());
  const report = [];

  for (const name of files) {
    if (SKIP.has(name) || !name.endsWith('.md')) continue;
    const slug = SLUGS[name];
    if (!slug) {
      report.push(`skip (no slug): ${name}`);
      continue;
    }

    const raw = readFileSync(join(POSTS_SRC, name), 'utf8');
    const { data, body } = parseFrontmatter(raw);
    const title = parseScalar(String(data.title ?? name.replace(/\.md$/, '')));
    const date = String(data.date ?? '').slice(0, 10) || '2026-01-01';
    const tagsSource = Array.isArray(data.tags) ? data.tags : data.tags ? [data.tags] : [];
    const categories = Array.isArray(data.categories) ? data.categories : data.categories ? [data.categories] : [];
    const tags = tagsSource.filter(Boolean);
    let content = transformBody(body, name);

    for (const match of content.matchAll(/!\[[^\]]*\]\((\/images\/blogupon\/[^)]+)\)/g)) {
      const relative = match[1].replace('/images/blogupon/', '');
      const sourcePath = join(IMAG_SRC, relative);
      const targetPath = join(IMAGES_OUT, relative);
      try {
        mkdirSync(dirname(targetPath), { recursive: true });
        copyFileSync(sourcePath, targetPath);
        copied.add(relative);
      } catch {
        content = content.replace(match[0], '');
      }
    }

    const cover = firstLocalImage(content);
    const frontmatter = [
      '---',
      `title: ${yamlString(title)}`,
      `description: ${yamlString(describe(body))}`,
      `pubDate: ${date}`,
      `category: ${yamlString(categories[0] ?? '随笔')}`,
      `tags: [${tags.map(yamlString).join(', ')}]`,
      ...(cover ? [`cover: ${yamlString(cover)}`] : []),
      '---',
      '',
    ].join('\n');

    writeFileSync(join(POSTS_OUT, `${slug}.md`), frontmatter + content, 'utf8');
    report.push(`post: ${name} -> /posts/blogupon/${slug}/`);
  }

  // About page from source/about/index.md, in its own folder.
  const aboutSource = join(SOURCE, 'about', 'index.md');
  if (statSync(aboutSource, { throwIfNoEntry: false })) {
    const { data, body } = parseFrontmatter(readFileSync(aboutSource, 'utf8'));
    const title = parseScalar(String(data.title ?? '关于'));
    mkdirSync(ABOUT_OUT, { recursive: true });
    writeFileSync(
      join(ABOUT_OUT, 'config.ts'),
      [
        "import { definePageConfig } from '../../../lib/pages';",
        '',
        'export default definePageConfig({',
        "  template: 'about',",
        `  title: ${yamlString(title)},`,
        `  description: ${yamlString(describe(body))},`,
        '});',
        '',
      ].join('\n'),
      'utf8',
    );
    writeFileSync(join(ABOUT_OUT, 'content.md'), transformBody(body, 'about'), 'utf8');
    report.push(`page: about -> /blogupon-about/`);
  }

  if (copied.size) {
    report.push(`assets: ${copied.size} file(s) -> ${posix.join(IMAGES_OUT)}/`);
  }
  console.log(report.join('\n'));
}

main();
