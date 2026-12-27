import type { BookStore } from "../store/book-store.js";
import { TRANSLATION_LANGS } from "../i18n/lang.js";
import { activeClaims, claimItems } from "./claims.js";
import type { Claim } from "./claims.js";
import { translationRules } from "./translations.js";

export const bookItem = (title: string) => `book:${title}`;

// --- List Backlog ---

export async function listBacklog(
  store: BookStore
): Promise<object> {
  const [backlog, claims] = await Promise.all([store.getBacklog(), activeClaims(store)]);

  const books = backlog.map((b) => {
    const reservedUntil = b.status === "pending" ? claims.get(bookItem(b.title)) : undefined;
    return {
      title: b.title,
      author: b.author,
      category: b.category,
      status: reservedUntil ? "in-progress" : b.status,
      ...(reservedUntil && { reservedUntil }),
    };
  });

  const pending = books.filter((b) => b.status === "pending");

  return {
    total: backlog.length,
    pending: pending.length,
    inProgress: books.filter((b) => b.status === "in-progress").length,
    books,
  };
}

// --- Generate Book ---

export interface BacklogEntry {
  title: string;
  author: string;
  year: number;
  category: string;
  tags: string[];
  isbn: string;
  status: "pending" | "in-progress" | "done" | "skipped";
  contributor: string | null;
}

export interface GenerateBookInput {
  title?: string;
  claim?: string;
}

/**
 * Subtitles are dropped so the slug stays short and readable: "Building a
 * Second Brain: A Proven Method to ..." would otherwise produce a 104-character
 * slug, past the 64-byte Vectorize id limit.
 */
function slugFor(title: string): string {
  return title
    .split(/[:–—]/)[0]
    .toLowerCase()
    .replace(/['']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
}

export async function generateBook(
  store: BookStore,
  input: GenerateBookInput
): Promise<object> {
  const [backlog, existingSlugs, template, example] = await Promise.all([
    store.getBacklog(),
    store.getAllSlugs(),
    store.getTemplate(),
    store.getExample(),
  ]);

  const pending = backlog.filter((b) => b.status === "pending");
  let entry: BacklogEntry | undefined;
  let reservation: Claim | undefined;

  if (input.title) {
    const titleLower = input.title.toLowerCase();
    entry = pending.find((b) => b.title.toLowerCase().includes(titleLower));
    if (!entry) {
      return {
        error: `No available book matching "${input.title}" found in backlog.`,
        pendingBooks: pending.map((b) => b.title),
      };
    }
    if (existingSlugs.includes(slugFor(entry.title))) {
      return {
        error: `Book "${entry.title}" already exists with slug "${slugFor(entry.title)}".`,
        suggestion: "Pick a different book from the backlog.",
      };
    }
    reservation = await claimItems(store, [bookItem(entry.title)], input.claim);
    if (reservation.items.length === 0) {
      return {
        error: `Another agent is already working on "${entry.title}".`,
        suggestion: "Call generate_book without a title to get the next free one. If you took this book yourself, pass the claim you received.",
      };
    }
  } else {
    const claims = await activeClaims(store);
    const free = pending.filter(
      (b) => !claims.has(bookItem(b.title)) && !existingSlugs.includes(slugFor(b.title))
    );
    // Another agent can take a book between the read above and the claim.
    for (const candidate of free) {
      const attempt = await claimItems(store, [bookItem(candidate.title)]);
      if (attempt.items.length > 0) {
        entry = candidate;
        reservation = attempt;
        break;
      }
    }
    if (!entry || !reservation) {
      return pending.some((b) => claims.has(bookItem(b.title)))
        ? { message: "Every pending book is being written by another agent. Reservations expire after an hour." }
        : { error: "No pending books in the backlog. All have been completed!" };
    }
  }

  const slug = slugFor(entry.title);

  return {
    book: {
      title: entry.title,
      author: entry.author,
      year: entry.year,
      category: entry.category,
      tags: entry.tags,
      isbn: entry.isbn,
      slug,
    },
    claim: reservation.claim,
    reservedUntil: reservation.reservedUntil,
    instructions: [
      `This book is reserved for you until ${reservation.reservedUntil}. If you need longer, call generate_book again with its title and your claim.`,
      "Generate a complete book summary in Markdown following the template and example below,",
      "then translate it to Portuguese and Spanish. A book is only published with all three.",
      "",
      "ENGLISH ORIGINAL: ALL of its content MUST be written in English. This includes section headings, body text,",
      "practical applications, framework names, and descriptions. Only direct quotes from the original",
      'book may appear in their original language. Set language: "en" in frontmatter.',
      "",
      "QUALITY REQUIREMENTS:",
      "- At least 150-200 non-empty lines of content (excluding frontmatter)",
      "- Include 5-7 Key Ideas, each with 2-3 substantive paragraphs and a **Practical application:** section",
      "- Frameworks and Models section should have 2-4 named frameworks with structured descriptions",
      "- Include 3-5 Key Quotes (use real, well-known quotes from the book)",
      "- Connections must reference existing books using [[slug]] format — ONLY use slugs from the list below",
      "- When to Use This Knowledge should list 5-8 specific scenarios",
      "- Focus on structured insights, original analysis, frameworks, and practical applications",
      "",
      "OUTPUT FORMAT:",
      "- Start with the --- frontmatter block on the very first line",
      "- Do NOT wrap in markdown code fences",
      "- Output raw markdown only",
      "",
      "TRANSLATIONS (made from your finished English summary):",
      ...TRANSLATION_LANGS.flatMap((lang) => [translationRules(lang), ""]),
      "AFTER GENERATING:",
      `Call the submit_book tool with: slug "${slug}", title "${entry.title}", author "${entry.author}", category "${entry.category}", the full English markdown as content, and translations { "pt": ..., "es": ... } with the full markdown of each.`,
    ].join("\n"),
    existingSlugs: existingSlugs.map((s) => `[[${s}]]`),
    template,
    example,
  };
}
