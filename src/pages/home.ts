import type { BookListing } from "../store/book-store.js";
import { escapeHtml, jsonLdScript, SITE_URL } from "../utils/seo.js";
import { VALID_CATEGORIES } from "../utils/validation.js";
import { CATEGORIES } from "./hubs.js";
import { renderDocument, renderHead, shortTitle } from "./layout.js";

const MCP_URL = `${SITE_URL}/mcp`;
const config = (value: unknown) => JSON.stringify(value, null, 2);

const CLIENTS = [
  {
    name: "Any client",
    how: "Finds the agents on your computer and sets them up. Works on macOS, Linux and WSL.",
    code: `curl -fsSL ${SITE_URL}/install.sh | bash`,
  },
  {
    name: "Claude Code",
    how: "Run once. Add --scope user to have it in every project.",
    code: `claude mcp add --transport http books-for-agents ${MCP_URL}`,
  },
  {
    name: "Claude Desktop",
    how: "In Settings, open Developer and Edit Config. Add this to claude_desktop_config.json, then restart. Requires Node.js.",
    code: config({
      mcpServers: { "books-for-agents": { command: "npx", args: ["-y", "mcp-remote", MCP_URL] } },
    }),
  },
  {
    name: "ChatGPT",
    how: "In the desktop app, open Settings, then Tools & plugins, and add an MCP server with this URL.",
    code: MCP_URL,
  },
  {
    name: "Cursor",
    how: "Save to .cursor/mcp.json in your project, then restart Cursor.",
    code: config({ mcpServers: { "books-for-agents": { url: MCP_URL } } }),
  },
  {
    name: "OpenClaw",
    how: "Add to ~/.openclaw/openclaw.json. Changes apply automatically.",
    code: config({ provider: { mcpServers: { "books-for-agents": { url: MCP_URL } } } }),
  },
];

const QUESTIONS = [
  "Should we rewrite this legacy system?",
  "My team avoids conflict",
  "I keep procrastinating on hard work",
  "What should I ask in a customer interview?",
];

/** `words` is the median length of each section across the catalog (December 2026). */
const CHAPTERS = [
  { name: "Key ideas", words: 1939, text: "The arguments that carry the book, each with a practical application." },
  { name: "Frameworks", words: 416, text: "Models and tables an agent can apply step by step." },
  { name: "Connections", words: 236, text: "Links to the other books that support or challenge it." },
  { name: "When to use", words: 176, text: "The situations where this book is the right one to reach for." },
  { name: "Key quotes", words: 138, text: "Short passages, attributed and ready to cite." },
];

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

/** What public/home.js needs to draw the shelf and filter the library. */
function catalogData(books: BookListing[]): string {
  const data = books.map((b) => ({
    s: b.slug,
    t: shortTitle(b.title),
    f: b.title,
    a: b.author,
    c: b.category,
    n: b.length,
  }));
  return `<script type="application/json" id="catalog">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

export function renderHome(listings: BookListing[]): string {
  const books = [...listings].sort((a, b) => shortTitle(a.title).localeCompare(shortTitle(b.title)));
  const count = (category: string) => books.filter((b) => b.category === category).length;

  return renderDocument({
    head: `${renderHead({
      title: "Books for Agents: Structured book knowledge for AI agents",
      description:
        "Open source knowledge base of structured book summaries for AI agents via MCP (Model Context Protocol). Any agent can connect and use them.",
      path: "/",
    })}
  ${jsonLdScript({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Books for Agents",
    url: `${SITE_URL}/`,
  })}
  <script src="/hero.js" defer></script>
  <script src="/home.js" defer></script>`,
    body: `<main id="main">
  <section class="hero">
    <div class="stage" id="stage"><canvas id="shelf" aria-hidden="true"></canvas></div>
    <div class="hero-copy">
      <h1>A private library for your agent</h1>
      <p>${books.length} books, distilled into ideas, frameworks and quotes that any MCP client can search and cite. Open source, with no API key.</p>
      <div class="acts">
        <a class="btn" href="#connect">Connect your agent</a>
        <a class="btn line" href="#library">Browse the library</a>
      </div>
    </div>
    <div class="now" id="now" hidden>
      <button id="prev" type="button" aria-label="Previous book"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <a id="now-link" href="/books"><strong id="now-t"></strong><span id="now-a"></span></a>
      <button id="next" type="button" aria-label="Next book"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    </div>
  </section>

  <section class="ask" id="ask">
    <div class="wrap">
      <div>
        <h2>Ask in plain words. It finds the right book.</h2>
        <form id="ask-form">
          <label class="vh" for="q">Your question</label>
          <input id="q" type="search" placeholder="Type a question or a topic" autocomplete="off" maxlength="200">
          <button class="btn dark" type="submit">Ask</button>
        </form>
        <div class="qs" id="qs">${QUESTIONS.map((q) => `<button type="button" aria-pressed="false">${escapeHtml(q)}</button>`).join("")}</div>
        <p class="fine">This is the same live search your agent uses. It matches meaning as well as words, and the number is the relevance score.</p>
      </div>
      <div class="ans" id="ans" aria-live="polite"></div>
    </div>
  </section>

  <section class="library" id="library">
    <div class="lib-head">
      <h2>The library</h2>
      <div class="tools">
        <label class="find"><span class="vh">Find a title or author</span><input id="find" type="search" placeholder="Find a title or author" autocomplete="off"></label>
        <div class="cats" id="cats" role="group" aria-label="Category">
          <button type="button" data-c="all" aria-pressed="true">All ${books.length}</button>
          ${VALID_CATEGORIES.map((c) => `<button type="button" data-c="${c}" aria-pressed="false">${CATEGORIES[c].name} ${count(c)}</button>`).join("\n          ")}
        </div>
      </div>
    </div>
    <p class="wall" id="wall">${books.map((b) => `<a href="/books/${b.slug}">${escapeHtml(shortTitle(b.title))}</a>`).join("<i>/</i> ")}</p>
    <p class="none" id="none" hidden>No book matches that yet. Once connected, your agent can suggest it.</p>
    <p class="more">Browse <a href="/books">all book summaries</a>, or go by category: ${VALID_CATEGORIES.map((c) => `<a href="/categories/${c}">${CATEGORIES[c].name.toLowerCase()}</a>`).join(", ")}. Have a problem to solve? Find <a href="/topics">frameworks by topic</a>.</p>
    <div class="peek" id="peek" aria-hidden="true"></div>
  </section>

  <section class="inside">
    <div class="wrap2">
      <div class="in-head">
        <h2>Every book opens to the same five chapters</h2>
        <p>Your agent can take the whole summary or only the chapter it needs. Each column rises with the typical length of its chapter.</p>
      </div>
      <div class="chapters">
        ${CHAPTERS.map(
          (c) =>
            `<div class="ch" style="--w:${c.words}"><div><h3>${c.name}</h3><p>${c.text}</p></div><b>${c.words.toLocaleString("en-US")} <small>words</small></b></div>`
        ).join("\n        ")}
      </div>
    </div>
  </section>

  <section class="voices">
    <div class="wrap2">
      <h2>What people say</h2>
      <div class="says">
        ${TESTIMONIALS.map(
          (t) =>
            `<figure><blockquote>“${t.text}”</blockquote><figcaption>${t.name ? `${t.name}, ` : ""}<a href="https://x.com/${t.handle}">@${t.handle}</a></figcaption></figure>`
        ).join("\n        ")}
      </div>
    </div>
  </section>

  <section class="connect" id="connect">
    <div class="wrap2">
      <h2>One line, and the library is yours</h2>
      <div class="con">
        <div class="tabs" id="tabs">${CLIENTS.map((c, i) => `<button type="button" aria-pressed="${i === 0}">${c.name}</button>`).join("")}</div>
        <div>
          ${CLIENTS.map(
            (c, i) => `<div class="pane"${i === 0 ? "" : " hidden"}>
            <p>${escapeHtml(c.how)}</p>
            <pre><code>${escapeHtml(c.code)}</code></pre>
            <button class="btn copy" type="button">Copy</button>
          </div>`
          ).join("\n          ")}
        </div>
      </div>
    </div>
  </section>

  <section class="give">
    <div class="wrap2">
      <h2>Donate your tokens</h2>
      <div>
        <p>Already connected? Ask your agent for the next book. It writes the summary with your tokens and adds it to the library, with no pull request.</p>
        <p class="say">“Generate the next book from the backlog”</p>
        <p><a href="https://github.com/danpalmieri/books-for-agents">Contribute on GitHub</a></p>
      </div>
    </div>
  </section>
  </main>
  ${catalogData(books)}`,
  });
}
