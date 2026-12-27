/**
 * What `generate_book` gives an agent to write a summary: the rules, the
 * skeleton and a worked example. Kept in code so that they change together
 * with the checks in utils/validation.ts.
 *
 * Agents imitate the example more than they follow the rules, so every line in
 * it has to be true, and it shows each part once instead of a whole summary:
 * a complete one makes every book come out with the same number of ideas.
 */
import type { BacklogEntry } from "./generate-book.js";
import { TRANSLATION_LANGS } from "../i18n/lang.js";
import { IDEA_LIMITS } from "../utils/validation.js";
import { translationRules } from "./translations.js";

export const SUMMARY_TEMPLATE = `---
title: "Book Title"
author: "Author Name"
year: 2011
category: "psychology"
tags: ["tag one", "tag two", "tag three", "tag four"]
language: "en"
isbn: ""
---

# Book Title

> **One-sentence summary:** What the book claims, and why it matters.

## Key Ideas

### 1. The Idea, Stated as a Claim

What the author claims and the reasoning behind it.

The evidence or story the book uses, with its specifics.

**Practical application:** One concrete action.

### 2. The Next Idea

...

## Frameworks and Models

### Name the Book Gives It

Steps, a table or a diagram: whatever shape it has in the book.

### Limits and Criticism

- **Short label:** What is disputed, outdated or outside the book's reach.

## Key Quotes

> "Exact words from the book." — Author Name

## Connections with Other Books

- [[slug]]: Where the two books agree, disagree or complete each other.

## When to Use This Knowledge

- When the user ...
`;

export const SUMMARY_EXAMPLE = `Excerpts from a summary of "Thinking, Fast and Slow". They show the level of detail each part needs. The number of items is not a model to copy.

> **One-sentence summary:** Kahneman argues that most judgments come from a fast, automatic mode of thinking whose errors are systematic, so we can learn to recognize the situations in which our intuition is likely to fail.

### 4. Plans Fail Because We Forecast from the Inside

People estimate a project by imagining its steps, which is what Kahneman calls the inside view. That scenario leaves out the obstacles nobody can name yet, so the forecast ends up close to a best case. The outside view ignores the details and asks how similar projects turned out. Kahneman and Tversky named the resulting error the planning fallacy.

He learned this from his own failure. His team was writing a high school curriculum on judgment and decision making in Israel, and its members estimated between 18 and 30 months to finish. He then asked the curriculum expert among them how comparable teams had done. About 40 percent had never finished, and the others had needed at least seven years. The expert knew this and had still given an optimistic estimate. The team carried on, took eight years, and the result was hardly used.

**Practical application:** Before you commit to a deadline, find three to five finished projects of the same kind and write down how long each one took. Start from their typical duration, and move away from it only for a difference you can name.

### Correcting a Forecast with the Outside View

1. Choose a reference class: finished projects similar to yours.
2. Find the statistics of that class, such as typical duration, cost and failure rate.
3. Use them as the baseline prediction.
4. Adjust the baseline with what is specific to your case, if you have reason to expect it to differ.

### Limits and Criticism

- **Priming:** Many of the studies in the chapter on priming did not replicate. Kahneman wrote in 2017 that he had "placed too much faith in underpowered studies."

> "We can be blind to the obvious, and we are also blind to our blindness." — Daniel Kahneman

- [[thinking-in-bets]]: Duke turns Kahneman's account of bias into habits for a group. He doubts that individuals can correct their own intuition, and she answers by having other people check it.

- When the user is estimating **how long a project will take**, or asks why their plans always run late.
- When someone is confident in a decision based on **a good story and little data**.
`;

/** Backlog entries come from suggestions, so their metadata can be missing or wrong. */
function metadataNote(entry: BacklogEntry): string {
  const missing = [
    !entry.year && "year",
    entry.tags.length === 0 && "tags",
    !entry.isbn && "isbn",
  ].filter(Boolean);
  return [
    "- The metadata in `book` came from a suggestion. Check it against the real book and correct it in the frontmatter.",
    ...(missing.length > 0 ? [`- Missing for this book: ${missing.join(", ")}.`] : []),
  ].join("\n");
}

export function summaryInstructions(entry: BacklogEntry, slug: string, reservedUntil: string): string {
  return [
    `This book is reserved for you until ${reservedUntil}. If you need longer, call generate_book again with its title and your claim.`,
    "Write a summary of it in English, then translate it to Portuguese and Spanish. A book is only published with all three.",
    "",
    "WHO READS IT: AI agents that answer people's questions with it, and people on the site. An agent often loads one section alone, so each section must make sense without the others. Someone who has not read the book should be able to explain its argument and act on it.",
    "",
    "1. BEFORE WRITING",
    "- If you can search the web or read files, check the table of contents, the main examples, the numbers and the quotes. Prefer the book itself, the publisher and the author.",
    "- List the claims that only this book makes, and the evidence it gives for each. This list decides the key ideas.",
    "- If you do not know this book well enough to name its actual arguments and examples, stop and tell the user. Do not submit a summary guessed from the title. The reservation expires by itself.",
    "",
    "2. ACCURACY",
    "- Every example, number, study and name must come from the book. If you are not sure of a detail, leave it out. What others found about the book goes only in Limits and Criticism, saying who found it.",
    "- Make clear who is speaking: the author's claims are the author's, not facts.",
    '- A framework, table or checklist that you put together yourself has "(a synthesis)" at the end of its heading.',
    "- Use your own words outside Key Quotes. The summary must not reproduce passages of the book.",
    "",
    "3. EACH PART",
    metadataNote(entry),
    "- title: the main title. Add the subtitle only if the title is unclear without it. year: first publication. tags: 4 to 7 topics, lowercase. isbn: only one you can confirm, in quotes; otherwise leave it as \"\".",
    "- One-sentence summary: the book's central claim, not its subject. Up to 40 words.",
    `- Key Ideas: as many as the book has, from ${IDEA_LIMITS[0]} to ${IDEA_LIMITS[1]}. Do not split or invent ideas to reach a number, and do not repeat one idea under two headings. The heading states the claim. Then 2 or 3 paragraphs give the claim, the reasoning and the book's own evidence.`,
    "- **Practical application:** every key idea ends with one. Say what to do, when, and how to tell whether it worked. It must be specific to that idea: advice that would fit any book does not count.",
    "- Frameworks and Models: usually 2 to 4, the ones the book is used for, detailed enough to apply without the book. Do not restate the key ideas, and do not add a glossary.",
    '- "### Limits and Criticism" closes that section when there is something real to say: findings that did not replicate, dated advice, serious objections, cases the book does not cover. Leave it out otherwise.',
    "- Key Quotes: up to 5, word for word. Include only quotes whose wording you can confirm. One confirmed quote is better than five approximate ones.",
    "- Connections: 3 to 7 books from `existingBooks`, only where you can name the specific point on which they agree, disagree or complete each other. Use get_book_section to check a book you do not know well.",
    "- When to Use This Knowledge: 5 to 8 situations, in the words a person would use to describe their problem. Search matches this section, so cover different situations instead of rephrasing one.",
    "",
    "4. STYLE",
    "- Plain, direct sentences. Cut any sentence that would be true of another book.",
    '- No praise for the book, no "not just X, but Y", no rhetorical questions, few dashes.',
    "- Usually 1,800 to 3,000 words. The length comes from the book: do not pad a short argument.",
    "",
    "5. FORMAT",
    "- Follow `template` exactly: same frontmatter fields, same \"## \" headings, same order. `example` shows the level of detail.",
    "- Raw Markdown, starting with the --- line. No code fence around it and no HTML.",
    "- All of it in English, whatever the original language of the book. A quote may stay in its original language if there is no English edition.",
    "",
    "6. BEFORE SUBMITTING, reread it and fix:",
    "- any example, number or quote you could not defend if asked for the source;",
    "- any idea without its practical application, or whose application is generic;",
    "- any paragraph that repeats another.",
    "Translate only after this.",
    "",
    "7. TRANSLATIONS, made from the finished English summary",
    ...TRANSLATION_LANGS.flatMap((lang) => [translationRules(lang), ""]),
    "8. SUBMIT",
    `Call submit_book with slug "${slug}", title "${entry.title}", author "${entry.author}", category "${entry.category}", the full English Markdown as content, and translations { "pt": ..., "es": ... } with the full Markdown of each.`,
  ].join("\n");
}
