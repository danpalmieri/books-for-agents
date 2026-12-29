import type { BookListing } from "../store/book-store.js";
import { escapeHtml, jsonLdScript, SITE_URL } from "../utils/seo.js";
import { VALID_CATEGORIES } from "../utils/validation.js";
import { LANGS, localePath } from "../i18n/lang.js";
import type { Lang } from "../i18n/lang.js";
import { UI } from "../i18n/ui.js";
import { featuredBooks, openingBooks } from "./featured.js";
import { bookLink, renderDocument, renderHead, shortTitle } from "./layout.js";

const MCP_URL = `${SITE_URL}/mcp`;
const config = (value: unknown) => JSON.stringify(value, null, 2);

/** A client with no name is any client. */
const CLIENTS: { name?: string; how: keyof (typeof UI)["en"]["home"]["how"]; code: string }[] = [
  {
    how: "any",
    code: `curl -fsSL ${SITE_URL}/install.sh | bash`,
  },
  {
    name: "Claude Code",
    how: "code",
    code: `claude mcp add --transport http books-for-agents ${MCP_URL}`,
  },
  {
    name: "Claude Desktop",
    how: "desktop",
    code: config({
      mcpServers: { "books-for-agents": { command: "npx", args: ["-y", "mcp-remote", MCP_URL] } },
    }),
  },
  {
    name: "ChatGPT",
    how: "chatgpt",
    code: MCP_URL,
  },
  {
    name: "Cursor",
    how: "cursor",
    code: config({ mcpServers: { "books-for-agents": { url: MCP_URL } } }),
  },
  {
    name: "OpenClaw",
    how: "openclaw",
    code: config({ provider: { mcpServers: { "books-for-agents": { url: MCP_URL } } } }),
  },
];

/** `words` is the median length of each section across the catalog (December 2026). */
const CHAPTERS = [
  { key: "ideas", words: 1939 },
  { key: "frameworks", words: 416 },
  { key: "connections", words: 236 },
  { key: "whenToUse", words: 176 },
  { key: "quotes", words: 138 },
] as const;

/** Real quotes, kept in the words people used. */
const TESTIMONIALS = [
  {
    name: "Sandro Lima",
    handle: "SandrolimaBR",
    text: "Connected Books for Agents to Claude and asked for leadership references. In seconds it pulled frameworks from The 7 Habits and applied them directly to my context. This MCP server is insane.",
  },
  {
    handle: "AnAzej",
    text: "Books for Agents is a game changer. Having structured book knowledge available to any AI agent through MCP is huge, and it really speeds up research and decision-making.",
  },
  {
    name: "Talíria Petrone",
    handle: "taliriapetrone",
    text: "Open source, no API keys, works with any MCP client. Added it to my ChatGPT setup in minutes. The search is surprisingly good at finding relevant books by topic.",
  },
  {
    name: "Dan Palmieri",
    handle: "dlpalmieri",
    text: "I built Books for Agents because I wanted my AI coding assistant to reference real book knowledge, not hallucinated summaries. Now any MCP agent can tap into structured insights from the best books, for free.",
  },
];

/**
 * What public/home.js needs: the whole catalog for the search, with `p` marking
 * the featured books (2 in the opening list, 1 only under their category).
 */
function catalogData(books: BookListing[], lang: Lang): string {
  const featured = new Set(featuredBooks(books));
  const opening = new Set(openingBooks(books));
  const data = books.map((b) => ({
    s: b.slug,
    t: shortTitle(b.title),
    f: b.title,
    a: b.author,
    c: b.category,
    n: b.length,
    p: opening.has(b) ? 2 : featured.has(b) ? 1 : undefined,
    u: localePath(b.lang, `/books/${b.slug}`),
  }));
  return `<script type="application/json" id="catalog">${JSON.stringify({ lang, books: data }).replace(/</g, "\\u003c")}</script>`;
}

export function renderHome(listings: BookListing[], lang: Lang): string {
  const t = UI[lang].home;
  const { categories } = UI[lang];
  const to = (path: string) => localePath(lang, path);
  const locale = { lang, path: "/", langs: LANGS };
  const books = [...listings].sort((a, b) => shortTitle(a.title).localeCompare(shortTitle(b.title), lang));
  const count = (category: string) => books.filter((b) => b.category === category).length;

  return renderDocument({
    ...locale,
    head: `${renderHead({
      ...locale,
      title: t.title,
      description: t.description,
    })}
  ${jsonLdScript({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Books for Agents",
    url: `${SITE_URL}${to("/")}`,
    inLanguage: lang,
  })}
  <script src="/hero.js" defer></script>
  <script src="/home.js" defer></script>`,
    body: `<main id="main">
  <section class="hero">
    <div class="stage" id="stage"><canvas id="shelf" aria-hidden="true"></canvas></div>
    <div class="hero-copy">
      <h1>${t.heading}</h1>
      <p>${t.lead(books.length)}</p>
      <div class="acts">
        <a class="btn" href="#connect">${t.connectAgent}</a>
        <a class="btn line" href="#library">${t.browse}</a>
      </div>
    </div>
    <div class="now" id="now" hidden>
      <button id="prev" type="button" aria-label="${t.prev}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <a id="now-link" href="${to("/books")}"><strong id="now-t"></strong><span id="now-a"></span></a>
      <button id="next" type="button" aria-label="${t.next}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>
  </section>

  <section class="ask" id="ask">
    <div class="wrap">
      <div>
        <h2>${t.askHeading}</h2>
        <form id="ask-form">
          <label class="vh" for="q">${t.askLabel}</label>
          <input id="q" type="search" placeholder="${t.askPlaceholder}" autocomplete="off" maxlength="200">
          <button class="btn dark" type="submit">${t.askButton}</button>
        </form>
        <div class="qs" id="qs">${t.questions.map((q) => `<button type="button" aria-pressed="false">${escapeHtml(q)}</button>`).join("")}</div>
        <p class="fine">${t.askNote}</p>
      </div>
      <div class="ans" id="ans" aria-live="polite"></div>
    </div>
  </section>

  <section class="library" id="library">
    <div class="lib-head">
      <h2>${t.libraryHeading}</h2>
      <div class="tools">
        <label class="find"><span class="vh">${t.find}</span><input id="find" type="search" placeholder="${t.find}" autocomplete="off"></label>
        <div class="cats" id="cats" role="group" aria-label="${t.category}">
          <button type="button" data-c="all" data-more="${t.seeAll(books.length)}" data-href="${to("/books")}" aria-pressed="true">${t.all} ${books.length}</button>
          ${VALID_CATEGORIES.map((c) => `<button type="button" data-c="${c}" data-more="${escapeHtml(t.seeCategory(count(c), categories[c].name))}" data-href="${to(`/categories/${c}`)}" aria-pressed="false">${categories[c].name} ${count(c)}</button>`).join("\n          ")}
        </div>
      </div>
    </div>
    <p class="wall" id="wall">${openingBooks(books).map((b) => `<a ${bookLink(b, lang).attrs}>${escapeHtml(shortTitle(b.title))}</a>`).join("<i>/</i> ")}</p>
    <p class="none" id="none" hidden>${t.none}</p>
    <p class="see"><a class="btn line" id="see" href="${to("/books")}">${t.seeAll(books.length)}</a></p>
    <p class="more">${t.moreHtml({
      topics: to("/topics"),
      categories: VALID_CATEGORIES.map(
        (c) => `<a href="${to(`/categories/${c}`)}">${categories[c].name.toLowerCase()}</a>`
      ).join(", "),
    })}</p>
    <div class="peek" id="peek" aria-hidden="true"></div>
  </section>

  <section class="inside">
    <div class="wrap2">
      <div class="in-head">
        <h2>${t.insideHeading}</h2>
        <p>${t.insideText}</p>
      </div>
      <div class="chapters">
        ${CHAPTERS.map(
          (c) =>
            `<div class="ch" style="--w:${c.words}"><div><h3>${t.chapters[c.key].name}</h3><p>${t.chapters[c.key].text}</p></div><b>${c.words.toLocaleString(lang)} <small>${t.words}</small></b></div>`
        ).join("\n        ")}
      </div>
    </div>
  </section>

  <section class="voices">
    <div class="wrap2">
      <h2>${t.voices}</h2>
      <div class="says"${lang === "en" ? "" : ` lang="en"`}>
        ${TESTIMONIALS.map(
          (q) =>
            `<figure><blockquote>“${q.text}”</blockquote><figcaption>${q.name ? `${q.name}, ` : ""}<a href="https://x.com/${q.handle}">@${q.handle}</a></figcaption></figure>`
        ).join("\n        ")}
      </div>
    </div>
  </section>

  <section class="connect" id="connect">
    <div class="wrap2">
      <h2>${t.connectHeading}</h2>
      <div class="con">
        <div class="tabs" id="tabs">${CLIENTS.map((c, i) => `<button type="button" aria-pressed="${i === 0}">${c.name ?? t.anyClient}</button>`).join("")}</div>
        <div>
          ${CLIENTS.map(
            (c, i) => `<div class="pane"${i === 0 ? "" : " hidden"}>
            <p>${escapeHtml(t.how[c.how])}</p>
            <pre><code>${escapeHtml(c.code)}</code></pre>
            <button class="btn copy" type="button">${UI[lang].book.copy}</button>
          </div>`
          ).join("\n          ")}
        </div>
      </div>
    </div>
  </section>

  <section class="give">
    <div class="wrap2">
      <h2>${t.giveHeading}</h2>
      <div>
        <p>${t.giveText}</p>
        ${t.givePrompts.map((p) => `<p class="say">“${p}”</p>`).join("\n        ")}
        <p><a href="https://github.com/danpalmieri/books-for-agents">${t.contribute}</a></p>
      </div>
    </div>
  </section>
  </main>
  ${catalogData(books, lang)}`,
  });
}
