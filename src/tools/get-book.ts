import type { BookStore } from "../store/book-store.js";
import type { Book } from "../types.js";
import { LANG_NAMES, isTranslationLang } from "../i18n/lang.js";

export interface GetBookInput {
  slug?: string;
  title?: string;
  language?: string;
}

export interface GetBookSectionInput {
  slug: string;
  section: "ideas" | "frameworks" | "quotes" | "connections" | "when-to-use";
  language?: string;
}

const sectionMap: Record<string, keyof Book["sections"]> = {
  ideas: "ideas",
  frameworks: "frameworks",
  quotes: "quotes",
  connections: "connections",
  "when-to-use": "whenToUse",
};

/** The book in the requested language, or the original and a note when it has no translation. */
async function inLanguage(
  store: BookStore,
  book: Book,
  language?: string
): Promise<{ book: Book; note?: string }> {
  if (!isTranslationLang(language)) return { book };
  const translated = await store.getTranslation(book.metadata.slug, language);
  if (translated) return { book: translated };
  return {
    book,
    note: `Not translated to ${LANG_NAMES[language].english} yet, so this is the English original. Use translate_book to add it.`,
  };
}

export async function getBook(store: BookStore, input: GetBookInput): Promise<object> {
  let book: Book | undefined;

  if (input.slug) {
    book = await store.getBySlug(input.slug);
  } else if (input.title) {
    book = await store.getByTitle(input.title);
  }

  if (!book) {
    const slugs = await store.getAllSlugs();
    return { error: "Book not found", availableSlugs: slugs };
  }

  const { book: shown, note } = await inLanguage(store, book, input.language);
  return {
    ...(note && { note }),
    metadata: shown.metadata,
    oneLiner: shown.oneLiner,
    content: shown.content,
  };
}

export async function getBookSection(
  store: BookStore,
  input: GetBookSectionInput
): Promise<object> {
  const book = await store.getBySlug(input.slug);
  if (!book) {
    const slugs = await store.getAllSlugs();
    return { error: "Book not found", availableSlugs: slugs };
  }

  const sectionKey = sectionMap[input.section];
  if (!sectionKey) {
    return {
      error: "Invalid section",
      validSections: Object.keys(sectionMap),
    };
  }

  const { book: shown, note } = await inLanguage(store, book, input.language);
  return {
    ...(note && { note }),
    title: shown.metadata.title,
    language: shown.metadata.language,
    section: input.section,
    content: shown.sections[sectionKey],
  };
}
