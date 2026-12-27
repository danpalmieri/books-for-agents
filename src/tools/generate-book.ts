import type { BookStore } from "../store/book-store.js";
import { activeClaims, claimItems } from "./claims.js";
import type { Claim } from "./claims.js";
import { SUMMARY_EXAMPLE, SUMMARY_TEMPLATE, summaryInstructions } from "./summary-guide.js";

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
  const [backlog, published] = await Promise.all([store.getBacklog(), store.getListings()]);
  const existingSlugs = published.map((b) => b.slug);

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
    instructions: summaryInstructions(entry, slug, reservation.reservedUntil),
    existingBooks: published.map((b) => `[[${b.slug}]] ${b.title}, by ${b.author}`),
    template: SUMMARY_TEMPLATE,
    example: SUMMARY_EXAMPLE,
  };
}
