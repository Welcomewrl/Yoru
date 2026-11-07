/**
 * Word count and reading-time estimation for post bodies.
 *
 * Chinese is counted per character and Latin text per word, then the two are
 * combined with their own reading speeds. A mixed-language post therefore gets
 * one stable estimate that is meaningful for both halves of the text.
 *
 * The functions are pure: they only read the input string and return numbers.
 * Markdown syntax (fenced code fences, inline code, images, link targets, HTML
 * tags, list/heading markers, table pipes and emphasis markers) is stripped
 * first so punctuation and markup do not inflate the count. Code text inside
 * fences is not counted because readers skim it rather than read it linearly.
 */

/** CJK characters: kana, hangul syllables, CJK extension A, unified ideographs, compatibility ideographs. */
const CJK_CHAR_PATTERN = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/g;

/** A Latin word: letters/digits, optionally joined by an apostrophe or a hyphen. */
const LATIN_WORD_PATTERN = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;

/** Reading speed for Chinese prose, in characters per minute. */
export const CJK_CHARS_PER_MINUTE = 300;

/** Reading speed for Latin prose, in words per minute. */
export const LATIN_WORDS_PER_MINUTE = 200;

/** Word count and reading-time breakdown for one post body. */
export interface ReadingStats {
  /** CJK characters, each counted as one word unit. */
  cjkChars: number;
  /** Latin words (runs of letters/digits). */
  latinWords: number;
  /** Displayed word count: `cjkChars + latinWords`. */
  wordCount: number;
  /** Estimated reading time in whole minutes; `0` for an empty body. */
  readingTime: number;
}

/** Remove Markdown syntax so only readable prose is counted. */
function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, ' ')
    .replace(/^\s{0,3}>\s?/gm, ' ')
    .replace(/^\s{0,3}[-*+]\s+(?:\[[ xX]\]\s+)?/gm, ' ')
    .replace(/^\s{0,3}\d+[.)]\s+/gm, ' ')
    .replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm, ' ')
    .replace(/[|*_~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function countMatches(text: string, pattern: RegExp): number {
  return text.match(pattern)?.length ?? 0;
}

/** Count CJK characters in a plain-text string. */
export function countCjkChars(text: string): number {
  return countMatches(text, CJK_CHAR_PATTERN);
}

/** Count Latin words in a plain-text string. */
export function countLatinWords(text: string): number {
  return countMatches(text, LATIN_WORD_PATTERN);
}

/** Count word units (CJK character + Latin word) in a Markdown string. */
export function countWords(markdown: string): number {
  const plain = stripMarkdown(markdown);
  return countCjkChars(plain) + countLatinWords(plain);
}

/** Full breakdown used by post pages and cards. */
export function getReadingStats(markdown: string): ReadingStats {
  const plain = stripMarkdown(markdown);
  const cjkChars = countCjkChars(plain);
  const latinWords = countLatinWords(plain);
  const wordCount = cjkChars + latinWords;
  const readingTime =
    wordCount === 0
      ? 0
      : Math.max(
          1,
          Math.ceil(cjkChars / CJK_CHARS_PER_MINUTE + latinWords / LATIN_WORDS_PER_MINUTE),
        );

  return { cjkChars, latinWords, wordCount, readingTime };
}

/** Estimated reading time in whole minutes (`0` for an empty body). */
export function estimateReadingTime(markdown: string): number {
  return getReadingStats(markdown).readingTime;
}
