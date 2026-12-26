import { renderPage } from "./layout.js";

export const MCP_GUIDE_PATH = "/guides/book-summaries-mcp-server";

const MCP_URL = "https://booksforagents.com/mcp";

function code(text: string): string {
  return `<pre><code>${text.replace(/</g, "&lt;")}</code></pre>`;
}

const desktopConfig = JSON.stringify(
  { mcpServers: { "books-for-agents": { command: "npx", args: ["-y", "mcp-remote", MCP_URL] } } },
  null,
  2
);
const cursorConfig = JSON.stringify(
  { mcpServers: { "books-for-agents": { url: MCP_URL } } },
  null,
  2
);

export function renderMcpGuide(bookCount: number): string {
  return renderPage({
    title: "Book Summaries MCP Server: Setup Guide",
    description:
      "Give Claude, ChatGPT, Cursor or any MCP client access to structured book summaries. Free remote server, no API key. Setup steps and example prompts.",
    path: MCP_GUIDE_PATH,
    crumbs: [{ name: "Books for Agents", path: "/" }, { name: "Book summaries MCP server" }],
    heading: "Book summaries MCP server: setup guide",
    intro: `Books for Agents is a free, open source MCP server that gives AI agents access to ${bookCount} structured <a href="/books">book summaries</a>. It runs remotely and needs no API key, so connecting takes one URL.`,
    body: `<div class="prose">
      ${code(MCP_URL)}

      <h2>What your agent can do with it</h2>
      <p>The Model Context Protocol (MCP) lets an AI client call external tools. Once connected, your agent can look up a real summary instead of relying on what it remembers about a book. It can also request one section, such as the frameworks, to keep token use low.</p>
      <ul>
        <li><code>search_books</code> finds books by topic, combining keywords and meaning.</li>
        <li><code>get_book</code> returns a full summary.</li>
        <li><code>get_book_section</code> returns only the ideas, frameworks, quotes, connections or use cases.</li>
        <li><code>list_categories</code> and <code>list_books_by_author</code> browse the catalog.</li>
      </ul>

      <h2>Connect your client</h2>
      <h3>Claude Code</h3>
      ${code(`claude mcp add --transport http books-for-agents ${MCP_URL}`)}
      <h3>Claude Desktop</h3>
      <p>Add this to <code>claude_desktop_config.json</code>, then restart Claude Desktop.</p>
      ${code(desktopConfig)}
      <h3>Cursor</h3>
      <p>Add this to <code>.cursor/mcp.json</code>, then restart Cursor.</p>
      ${code(cursorConfig)}
      <h3>ChatGPT and other clients</h3>
      <p>Add a remote MCP server in the client's settings and use the URL above. No authentication is required.</p>

      <h2>Prompts to try</h2>
      <ul>
        <li>“I have ten projects and time for three. Use a <a href="/topics/prioritization">prioritization framework</a> from a book to help me choose.”</li>
        <li>“Review this function using the frameworks from <a href="/books/clean-code">Clean Code</a>.”</li>
        <li>“Prepare me for a salary negotiation with ideas from <a href="/books/never-split-the-difference">Never Split the Difference</a>.”</li>
        <li>“Which books would challenge this <a href="/topics/startups">startup</a> plan, and why?”</li>
      </ul>

      <h2>Common questions</h2>
      <h3>Does it contain the full text of the books?</h3>
      <p>No. The summaries are original analyses, not reproductions of the books.</p>
      <h3>Can I add a book?</h3>
      <p>Yes. A connected agent can suggest a title or submit a summary, which is checked against the content rules before it is published.</p>
      <h3>Can I reuse the content?</h3>
      <p>The code is MIT licensed and the summaries are CC BY-SA 4.0. Both are on <a href="https://github.com/danpalmieri/books-for-agents">GitHub</a>.</p>
      </div>`,
  });
}
