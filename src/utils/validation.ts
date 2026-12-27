/**
 * Server-side gates for the write tools (`submit_book`, `submit_translation`,
 * `suggest_book`).
 *
 * Two independent layers, plus a comparison with the original for translations:
 *  1. A structural quality gate — a summary must actually look like a summary
 *     (valid slug, complete frontmatter, five populated sections, real
 *     cross-references). This is what stops the bulk of automated junk.
 *  2. A name heuristic — catches entries that are structurally plausible but
 *     obviously synthetic ("A Very Unique Test Book XYZ123" by "Test Author").
 *     Deliberately conservative: real titles containing "test" (Test Driven
 *     Development, The Mom Test) must pass.
 */

import type { Book } from "../types.js";
import { LANGS, LANG_NAMES, SUMMARY_LABELS } from "../i18n/lang.js";
import type { Lang, TranslationLang } from "../i18n/lang.js";

export const VALID_CATEGORIES = [
  "business",
  "psychology",
  "technology",
  "self-improvement",
] as const;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Placeholder tokens no real book title contains. Any single hit rejects. */
const MASH_TOKEN = /^(?:xyz|abc|pdq|qux|foo|asdf|qwerty|zzz+|lorem|ipsum|boogaloo)+\d*$/;
const MASH_NUMBER = /^(?:123|321|999+|987|000|12345|123456|\d{6,})$/;

/** Vocabulary of automated testing. Two hits, or one plus filler, rejects. */
const TEST_TOKENS = new Set([
  "test", "tests", "testing", "tester",
  "verification", "verify", "verified", "verifying",
  "dummy", "fake", "mock", "placeholder", "sample", "probe",
  "debug", "sandbox", "scratch", "submit", "submission",
]);

/** Padding words that generated test names lean on. Three hits rejects. */
const FILLER_TOKENS = new Set([
  "unique", "totally", "truly", "obscure", "minimal",
  "edge", "agent", "tool", "functional", "novel", "very",
]);

/** Author fields that are never a real person or imprint. */
const FAKE_AUTHOR = /\b(?:author|test|tests|testing|tester|verification|verify|dummy|fake|mock|placeholder|anonymous|unknown|jane doe|john doe|foo bar|n\/?a)\b/i;

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/**
 * Returns the reason the text looks like a test artifact, or null if it passes.
 */
export function testArtifactReason(text: string): string | null {
  const tokens = tokenize(text);
  if (tokens.length === 0) return null;

  for (const token of tokens) {
    if (MASH_TOKEN.test(token)) return `contains the placeholder token "${token}"`;
    if (MASH_NUMBER.test(token)) return `contains the filler number "${token}"`;
  }

  const testHits = tokens.filter((t) => TEST_TOKENS.has(t));
  const fillerHits = tokens.filter((t) => FILLER_TOKENS.has(t));

  if (testHits.length >= 2) {
    return `reads as a test fixture (${testHits.join(", ")})`;
  }
  if (testHits.length >= 1 && fillerHits.length >= 1) {
    return `reads as a test fixture (${[...testHits, ...fillerHits].join(", ")})`;
  }
  if (fillerHits.length >= 3) {
    return `reads as generated filler (${fillerHits.join(", ")})`;
  }
  return null;
}

/** Shared checks over the title/author/category triple. */
function validateIdentity(
  input: { title: string; author: string; category: string; year?: number },
  errors: string[]
): void {
  const title = (input.title ?? "").trim();
  const author = (input.author ?? "").trim();

  if (title.length < 2) {
    errors.push("title is required.");
  } else {
    const reason = testArtifactReason(title);
    if (reason) errors.push(`title "${title}" ${reason}.`);
  }

  if (author.length < 2) {
    errors.push("author is required.");
  } else if (FAKE_AUTHOR.test(author)) {
    errors.push(`author "${author}" is a placeholder, not a real author.`);
  } else {
    const reason = testArtifactReason(author);
    if (reason) errors.push(`author "${author}" ${reason}.`);
  }

  if (!VALID_CATEGORIES.includes(input.category as (typeof VALID_CATEGORIES)[number])) {
    errors.push(
      `category "${input.category}" is not valid. Use one of: ${VALID_CATEGORIES.join(", ")}.`
    );
  }

  if (input.year !== undefined && input.year !== 0) {
    const maxYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(input.year) || input.year < -500 || input.year > maxYear) {
      errors.push(`year ${input.year} is not a plausible publication year.`);
    }
  }
}

export function validateSuggestion(input: {
  title: string;
  author: string;
  category: string;
  year?: number;
}): string[] {
  const errors: string[] = [];
  validateIdentity(input, errors);
  return errors;
}

/** Minimum characters per section, sized well below the smallest real summary. */
const MIN_SECTION_LENGTH = {
  ideas: 600,
  frameworks: 200,
  // Low on purpose: one real quote must pass, or agents invent the others.
  quotes: 40,
  connections: 150,
  whenToUse: 150,
} as const;

/** Fewest and most key ideas in a summary. */
export const IDEA_LIMITS = [3, 8] as const;

const MIN_TAGS = 3;

const MIN_CONTENT_LENGTH = 2500;
const MIN_ONE_LINER_LENGTH = 40;

const SECTION_LABELS: Record<keyof typeof MIN_SECTION_LENGTH, string> = {
  ideas: "Key Ideas",
  frameworks: "Frameworks and Models",
  quotes: "Key Quotes",
  connections: "Connections with Other Books",
  whenToUse: "When to Use This Knowledge",
};

/** An ISBN-10 or ISBN-13 with a correct check digit, which invented ones rarely have. */
export function isValidIsbn(value: string): boolean {
  const digits = value.replace(/[\s-]/g, "").toUpperCase();
  if (/^97[89]\d{10}$/.test(digits)) {
    return [...digits].reduce((sum, d, i) => sum + Number(d) * (i % 2 ? 3 : 1), 0) % 10 === 0;
  }
  if (/^\d{9}[\dX]$/.test(digits)) {
    return [...digits].reduce((sum, d, i) => sum + (d === "X" ? 10 : Number(d)) * (10 - i), 0) % 11 === 0;
  }
  return false;
}

export interface SubmissionContext {
  /** Slugs already published, used to validate `[[slug]]` cross-references. */
  existingSlugs: string[];
  /** Lowercased titles already published, used to catch near-duplicate spam. */
  existingTitles: string[];
}

export function validateSubmission(
  input: { slug: string; title: string; author: string; category: string },
  book: Book,
  ctx: SubmissionContext
): string[] {
  const errors: string[] = [];
  const slug = (input.slug ?? "").trim();

  if (!SLUG_PATTERN.test(slug)) {
    errors.push(
      `slug "${slug}" is malformed. Use lowercase words separated by single hyphens (e.g. the-power-of-habit).`
    );
  } else if (slug.length > 120) {
    errors.push(`slug "${slug}" is too long (max 120 characters).`);
  } else {
    const reason = testArtifactReason(slug);
    if (reason) errors.push(`slug "${slug}" ${reason}.`);
  }

  // The frontmatter is the record that gets stored, so validate that — not
  // just the tool arguments, which can disagree with it.
  validateIdentity(
    {
      title: book.metadata.title || input.title,
      author: book.metadata.author || input.author,
      category: book.metadata.category || input.category,
      year: book.metadata.year,
    },
    errors
  );

  const title = (book.metadata.title || input.title || "").trim().toLowerCase();
  if (title && ctx.existingTitles.includes(title)) {
    errors.push(
      `a book titled "${book.metadata.title || input.title}" is already published. Use get_book to read it instead of submitting a duplicate.`
    );
  }

  if (book.content.length < MIN_CONTENT_LENGTH) {
    errors.push(
      `content is only ${book.content.length} characters. A complete summary needs at least ${MIN_CONTENT_LENGTH}.`
    );
  }

  if (book.oneLiner.length < MIN_ONE_LINER_LENGTH) {
    errors.push(
      'missing a one-sentence summary. Add a `> **One-sentence summary:** ...` line near the top.'
    );
  }

  for (const key of Object.keys(MIN_SECTION_LENGTH) as (keyof typeof MIN_SECTION_LENGTH)[]) {
    const section = book.sections[key];
    if (!section) {
      errors.push(`missing the "## ${SECTION_LABELS[key]}" section.`);
    } else if (section.length < MIN_SECTION_LENGTH[key]) {
      errors.push(
        `section "${SECTION_LABELS[key]}" is only ${section.length} characters; it needs at least ${MIN_SECTION_LENGTH[key]}.`
      );
    }
  }

  const { year, tags, isbn } = book.metadata;
  if (!year) errors.push("the frontmatter needs the `year` the book was first published.");
  if (!Array.isArray(tags) || tags.length < MIN_TAGS) {
    errors.push(`the frontmatter needs \`tags\` as a JSON array with at least ${MIN_TAGS} topics.`);
  }
  if (isbn && !isValidIsbn(isbn)) {
    errors.push(`isbn "${isbn}" is not a valid ISBN. Correct it, or leave it as "" if you cannot confirm it.`);
  }

  // Each idea is checked by itself, so the message can say which one to fix.
  const ideas = book.sections.ideas.split(/^### /m).slice(1);
  if (book.sections.ideas && (ideas.length < IDEA_LIMITS[0] || ideas.length > IDEA_LIMITS[1])) {
    errors.push(
      `"Key Ideas" has ${ideas.length} "### " ideas. Use ${IDEA_LIMITS[0]} to ${IDEA_LIMITS[1]}, as many as the book has.`
    );
  }
  for (const idea of ideas) {
    if (!idea.includes("**Practical application:**")) {
      errors.push(`the idea "${idea.split("\n")[0].trim()}" has no "**Practical application:**".`);
    }
  }

  if (book.sections.quotes && !/^>\s*\S/m.test(book.sections.quotes)) {
    errors.push('"Key Quotes" needs at least one quote, in the form `> "Exact words." — Author`.');
  }

  const referenced = [...new Set([...book.content.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1]))];
  const unknown = referenced.filter((s) => s !== slug && !ctx.existingSlugs.includes(s));
  if (unknown.length > 0) {
    errors.push(
      `cross-references point to books that do not exist: ${unknown.join(", ")}. Only use slugs returned by generate_book, and call suggest_book to queue the missing ones.`
    );
  }

  return errors;
}

/** Common words that tell the three languages apart. */
const LANGUAGE_WORDS: Record<Lang, Set<string>> = {
  en: new Set(["the", "and", "of", "is", "that", "to", "with", "for", "you", "are"]),
  pt: new Set(["não", "uma", "você", "são", "em", "um", "os", "do", "da", "é", "ao", "mais"]),
  es: new Set(["el", "los", "las", "una", "y", "es", "del", "en", "un", "al", "más"]),
};

export function detectLanguage(text: string): Lang {
  const counts: Record<Lang, number> = { en: 0, pt: 0, es: 0 };
  for (const word of text.toLowerCase().match(/\p{L}+/gu) ?? []) {
    for (const lang of LANGS) if (LANGUAGE_WORDS[lang].has(word)) counts[lang]++;
  }
  return LANGS.reduce((best, lang) => (counts[lang] > counts[best] ? lang : best));
}

const slugLinks = (text: string) => new Set([...text.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1]));
const webLinks = (text: string) => new Set(text.match(/(?:https?:)?\/\/[^\s)>\]"]+/gi) ?? []);
const count = (text: string, pattern: RegExp) => (text.match(pattern) ?? []).length;

/**
 * A translation is measured against its original: same structure and
 * references, similar length, right language. Portuguese and Spanish run
 * somewhat longer than English.
 */
export function validateTranslation(book: Book, original: Book, lang: TranslationLang): string[] {
  const errors: string[] = [];
  const labels = SUMMARY_LABELS[lang];
  const source = original.content;
  const text = book.content;

  const { title } = book.metadata;
  if (title.length < 2 || title.length > 200) {
    errors.push("the frontmatter needs a `title`, up to 200 characters.");
  }

  const ratio = text.length / source.length;
  if (ratio < 0.75 || ratio > 1.7) {
    errors.push(
      `the translation has ${text.length} characters and the original ${source.length}. Translate all of it, without summarizing or adding.`
    );
  }

  const detected = detectLanguage(text);
  if (detected !== lang) {
    errors.push(`the text reads as ${LANG_NAMES[detected].english}, not ${LANG_NAMES[lang].english}.`);
  }

  if (original.oneLiner && book.oneLiner.length < MIN_ONE_LINER_LENGTH) {
    errors.push(`missing the "> **${labels.oneLiner}:** ..." line.`);
  }

  for (const key of Object.keys(SECTION_LABELS) as (keyof typeof SECTION_LABELS)[]) {
    const from = original.sections[key].length;
    if (from === 0) continue;
    const to = book.sections[key].length;
    if (to === 0) errors.push(`missing the "## ${labels[key]}" section.`);
    else if (to < from * 0.6) errors.push(`section "${labels[key]}" is much shorter than the original.`);
  }

  for (const [name, pattern] of [
    ['"##"', /^## /gm],
    ['"###"', /^### /gm],
  ] as const) {
    const [from, to] = [count(source, pattern), count(text, pattern)];
    if (from !== to) errors.push(`the original has ${from} ${name} headings and the translation ${to}.`);
  }

  const practical = count(source, /\*\*Practical application:\*\*/gi);
  const translatedPractical = count(text, new RegExp(`\\*\\*${labels.practical}:\\*\\*`, "gi"));
  if (practical !== translatedPractical) {
    errors.push(
      `the original has ${practical} "**Practical application:**" and the translation ${translatedPractical} "**${labels.practical}:**".`
    );
  }

  const [from, to] = [slugLinks(source), slugLinks(text)];
  const missing = [...from].filter((s) => !to.has(s));
  const extra = [...to].filter((s) => !from.has(s));
  if (missing.length > 0) errors.push(`missing cross-references: ${missing.join(", ")}.`);
  if (extra.length > 0) errors.push(`cross-references that are not in the original: ${extra.join(", ")}.`);

  const known = webLinks(source);
  const added = [...webLinks(text)].filter((url) => !known.has(url));
  if (added.length > 0) errors.push(`links that are not in the original: ${added.join(", ")}.`);

  return errors;
}
