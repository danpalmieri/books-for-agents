import type { BookStore, Translation } from "../store/book-store.js";
import { TRANSLATION_LANGS } from "../i18n/lang.js";
import type { TranslationLang } from "../i18n/lang.js";
import { activeClaims } from "./claims.js";
import { bookItem } from "./generate-book.js";
import { readTranslation } from "./translations.js";
import { parseBookFromContent } from "../utils/markdown-parser.js";
import { validateSubmission } from "../utils/validation.js";

export interface SubmitBookInput {
  slug: string;
  title: string;
  author: string;
  category: string;
  content: string;
  /** Full Markdown of the same summary in each other language. */
  translations: Record<TranslationLang, string>;
}

export async function submitBook(
  input: SubmitBookInput,
  store: BookStore
): Promise<object> {
  // Check for duplicate
  const existing = await store.getBySlug(input.slug);
  if (existing) {
    return {
      error: `A book with slug "${input.slug}" already exists.`,
      suggestion: "Pick a different book from the backlog using generate_book.",
    };
  }

  // Parse markdown content into a Book object
  const book = parseBookFromContent(input.content, input.slug);

  // Quality gate — nothing reaches the knowledge base without passing it
  const published = await store.getAllTitles();
  const allSlugs = published.map((b) => b.slug);
  const errors = validateSubmission(input, book, {
    existingSlugs: allSlugs,
    existingTitles: published.map((b) => b.title.trim().toLowerCase()),
  });

  const translations: Translation[] = [];
  for (const lang of TRANSLATION_LANGS) {
    const content = input.translations?.[lang];
    if (typeof content !== "string" || !content.trim()) {
      errors.push(`translations.${lang} is required: every book is published in English, Portuguese and Spanish.`);
      continue;
    }
    const translation = readTranslation(content, lang, book);
    errors.push(...translation.errors.map((e) => `translations.${lang}: ${e}`));
    translations.push({ lang, book: translation.book });
  }

  if (errors.length > 0) {
    return {
      error: `Submission rejected: it does not meet the content standards (${errors.length} problem${errors.length > 1 ? "s" : ""}).`,
      problems: errors,
      suggestion:
        "Fix the problems and resubmit the complete summary. To see the template, example and instructions again, call generate_book with the title and your claim.",
    };
  }

  // Insert into D1
  await store.insertBook(book, translations);

  // Mark backlog entry as done
  await store.updateBacklogStatus(input.title, "done", "mcp-agent");
  await store.releaseBacklogItem(bookItem(input.title));

  // Check remaining backlog for nudge
  const [backlog, claims] = await Promise.all([store.getBacklog(), activeClaims(store)]);
  const pending = backlog.filter((b) => b.status === "pending" && !claims.has(bookItem(b.title)));

  const result: Record<string, unknown> = {
    success: true,
    slug: input.slug,
    title: input.title,
    message: `Book "${input.title}" published in English, Portuguese and Spanish. It is now available via search_books and get_book.`,
  };

  if (pending.length > 0) {
    result.nextAction = `There are ${pending.length} books free in the backlog. Call generate_book() to get the next one.`;
  }

  return result;
}
