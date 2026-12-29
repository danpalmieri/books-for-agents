import type { BookListing } from "../store/book-store.js";
import type { VALID_CATEGORIES } from "../utils/validation.js";

/**
 * The books listed in the library section of the home page, best known first.
 * It opens with the first six of each category; choosing a category shows all
 * of its list. A slug that is not published is skipped.
 */
const FEATURED: Record<(typeof VALID_CATEGORIES)[number], string[]> = {
  business: [
    "the-lean-startup",
    "zero-to-one",
    "good-to-great",
    "never-split-the-difference",
    "the-hard-thing-about-hard-things",
    "how-to-win-friends-and-influence-people",
    "start-with-why",
    "thinking-in-systems",
    "the-innovators-dilemma",
    "antifragile",
    "high-output-management",
    "principles",
  ],
  psychology: [
    "atomic-habits",
    "thinking-fast-and-slow",
    "influence-the-psychology-of-persuasion",
    "flow",
    "sapiens",
    "the-psychology-of-money",
    "mindset-the-new-psychology-of-success",
    "quiet",
    "the-power-of-habit",
    "drive-the-surprising-truth-about-what-motivates-us",
    "the-body-keeps-the-score",
    "emotional-intelligence",
  ],
  technology: [
    "the-pragmatic-programmer",
    "clean-code",
    "designing-data-intensive-applications",
    "the-design-of-everyday-things",
    "the-mythical-man-month",
    "the-phoenix-project",
    "refactoring",
    "godel-escher-bach",
    "dont-make-me-think",
    "inspired",
    "team-topologies",
    "algorithms-to-live-by",
  ],
  "self-improvement": [
    "deep-work",
    "mans-search-for-meaning",
    "meditations",
    "essentialism",
    "the-7-habits-of-highly-effective-people",
    "getting-things-done",
    "the-war-of-art",
    "the-almanack-of-naval-ravikant",
    "four-thousand-weeks",
    "grit",
    "ultralearning",
    "the-alchemist",
  ],
};

const OPENING_PER_CATEGORY = 6;

const pick = (listings: BookListing[], perCategory?: number) => {
  const slugs = new Set(Object.values(FEATURED).flatMap((list) => list.slice(0, perCategory)));
  return listings.filter((b) => slugs.has(b.slug));
};

/** Both keep the order of `listings`. */
export const featuredBooks = (listings: BookListing[]) => pick(listings);
export const openingBooks = (listings: BookListing[]) => pick(listings, OPENING_PER_CATEGORY);
