import { LANGS, localePath } from "../i18n/lang.js";
import type { Lang } from "../i18n/lang.js";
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

interface Guide {
  title: string;
  description: string;
  crumb: string;
  heading: string;
  introHtml: (books: number, to: (path: string) => string) => string;
  bodyHtml: (to: (path: string) => string) => string;
}

const GUIDE: Record<Lang, Guide> = {
  en: {
    title: "Book Summaries MCP Server: Setup Guide",
    description:
      "Give Claude, ChatGPT, Cursor or any MCP client access to structured book summaries. Free remote server, no API key. Setup steps and example prompts.",
    crumb: "Book summaries MCP server",
    heading: "Book summaries MCP server: setup guide",
    introHtml: (books, to) =>
      `Books for Agents is a free, open source MCP server that gives AI agents access to ${books} structured <a href="${to("/books")}">book summaries</a>. It runs remotely and needs no API key, so connecting takes one URL.`,
    bodyHtml: (to) => `<div class="prose">
      ${code(MCP_URL)}

      <h2>What your agent can do with it</h2>
      <p>The Model Context Protocol (MCP) lets an AI client call external tools. Once connected, your agent can look up a real summary instead of relying on what it remembers about a book. It can also request one section, such as the frameworks, to keep token use low.</p>
      <ul>
        <li><code>search_books</code> finds books by topic, combining keywords and meaning.</li>
        <li><code>get_book</code> returns a full summary.</li>
        <li><code>get_book_section</code> returns only the ideas, frameworks, quotes, connections or use cases.</li>
        <li><code>get_mind_map</code> returns the mind map of a book as a short list, with a link to the interactive map.</li>
        <li><code>list_categories</code> and <code>list_books_by_author</code> browse the catalog.</li>
        <li>Search and reading take a <code>language</code>: <code>en</code>, <code>pt</code> or <code>es</code>. Books not translated yet come back in English.</li>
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
        <li>“I have ten projects and time for three. Use a <a href="${to("/topics/prioritization")}">prioritization framework</a> from a book to help me choose.”</li>
        <li>“Review this function using the frameworks from <a href="${to("/books/clean-code")}">Clean Code</a>.”</li>
        <li>“Prepare me for a salary negotiation with ideas from <a href="${to("/books/never-split-the-difference")}">Never Split the Difference</a>.”</li>
        <li>“Which books would challenge this <a href="${to("/topics/startups")}">startup</a> plan, and why?”</li>
      </ul>

      <h2>Common questions</h2>
      <h3>Does it contain the full text of the books?</h3>
      <p>No. The summaries are original analyses, not reproductions of the books.</p>
      <h3>Can I add a book?</h3>
      <p>Yes. A connected agent can suggest a title, submit a summary or translate a book. Everything is checked against the content rules before it is published.</p>
      <h3>Can I reuse the content?</h3>
      <p>The code is MIT licensed and the summaries are CC BY-SA 4.0. Both are on <a href="https://github.com/danpalmieri/books-for-agents">GitHub</a>.</p>
      </div>`,
  },
  pt: {
    title: "Servidor MCP de resumos de livros: como configurar",
    description:
      "Dê ao Claude, ao ChatGPT, ao Cursor ou a qualquer cliente MCP acesso a resumos de livros estruturados. Servidor remoto grátis, sem chave de API.",
    crumb: "Servidor MCP de resumos de livros",
    heading: "Servidor MCP de resumos de livros: como configurar",
    introHtml: (books, to) =>
      `O Books for Agents é um servidor MCP grátis e de código aberto que dá a agentes de IA acesso a ${books} <a href="${to("/books")}">resumos de livros</a> estruturados. Ele é remoto e não pede chave de API, então basta uma URL para conectar.`,
    bodyHtml: (to) => `<div class="prose">
      ${code(MCP_URL)}

      <h2>O que o seu agente pode fazer com ele</h2>
      <p>O Model Context Protocol (MCP) permite que um cliente de IA use ferramentas externas. Depois de conectado, o seu agente consulta um resumo de verdade em vez de confiar no que lembra do livro. Ele também pode pedir uma única seção, como os frameworks, para gastar menos tokens.</p>
      <ul>
        <li><code>search_books</code> encontra livros por tema, combinando palavras-chave e significado.</li>
        <li><code>get_book</code> devolve o resumo completo.</li>
        <li><code>get_book_section</code> devolve só as ideias, os frameworks, as citações, as conexões ou os casos de uso.</li>
        <li><code>get_mind_map</code> devolve o mapa mental do livro em uma lista curta, com o link do mapa interativo.</li>
        <li><code>list_categories</code> e <code>list_books_by_author</code> navegam pelo catálogo.</li>
        <li>A busca e a leitura aceitam <code>language</code>: <code>en</code>, <code>pt</code> ou <code>es</code>. Livros ainda sem tradução voltam em inglês.</li>
      </ul>

      <h2>Conecte o seu cliente</h2>
      <h3>Claude Code</h3>
      ${code(`claude mcp add --transport http books-for-agents ${MCP_URL}`)}
      <h3>Claude Desktop</h3>
      <p>Adicione isto ao <code>claude_desktop_config.json</code> e reinicie o Claude Desktop.</p>
      ${code(desktopConfig)}
      <h3>Cursor</h3>
      <p>Adicione isto ao <code>.cursor/mcp.json</code> e reinicie o Cursor.</p>
      ${code(cursorConfig)}
      <h3>ChatGPT e outros clientes</h3>
      <p>Adicione um servidor MCP remoto nas configurações do cliente e use a URL acima. Não é preciso autenticação.</p>

      <h2>Pedidos para testar</h2>
      <ul>
        <li>“Tenho dez projetos e tempo para três. Use um <a href="${to("/topics/prioritization")}">framework de priorização</a> de algum livro para me ajudar a escolher.”</li>
        <li>“Revise esta função usando os frameworks de <a href="${to("/books/clean-code")}">Código limpo</a>.”</li>
        <li>“Me prepare para uma negociação de salário com ideias de <a href="${to("/books/never-split-the-difference")}">Negocie como se sua vida dependesse disso</a>.”</li>
        <li>“Quais livros questionariam este plano de <a href="${to("/topics/startups")}">startup</a>, e por quê?”</li>
      </ul>

      <h2>Perguntas frequentes</h2>
      <h3>Tem o texto completo dos livros?</h3>
      <p>Não. Os resumos são análises originais, não reproduções dos livros.</p>
      <h3>Posso adicionar um livro?</h3>
      <p>Sim. Um agente conectado pode sugerir um título, enviar um resumo ou traduzir um livro. Tudo é conferido com as regras de conteúdo antes de ser publicado.</p>
      <h3>Posso reutilizar o conteúdo?</h3>
      <p>O código tem licença MIT e os resumos têm licença CC BY-SA 4.0. Os dois estão no <a href="https://github.com/danpalmieri/books-for-agents">GitHub</a>.</p>
      </div>`,
  },
  es: {
    title: "Servidor MCP de resúmenes de libros: configuración",
    description:
      "Dale a Claude, ChatGPT, Cursor o cualquier cliente MCP acceso a resúmenes de libros estructurados. Servidor remoto gratis, sin clave de API.",
    crumb: "Servidor MCP de resúmenes de libros",
    heading: "Servidor MCP de resúmenes de libros: cómo configurarlo",
    introHtml: (books, to) =>
      `Books for Agents es un servidor MCP gratuito y de código abierto que da a los agentes de IA acceso a ${books} <a href="${to("/books")}">resúmenes de libros</a> estructurados. Es remoto y no pide clave de API, así que basta una URL para conectarse.`,
    bodyHtml: (to) => `<div class="prose">
      ${code(MCP_URL)}

      <h2>Qué puede hacer tu agente con él</h2>
      <p>El Model Context Protocol (MCP) permite que un cliente de IA use herramientas externas. Una vez conectado, tu agente consulta un resumen real en lugar de confiar en lo que recuerda del libro. También puede pedir una sola sección, como los modelos, para gastar menos tokens.</p>
      <ul>
        <li><code>search_books</code> encuentra libros por tema, combinando palabras clave y significado.</li>
        <li><code>get_book</code> devuelve el resumen completo.</li>
        <li><code>get_book_section</code> devuelve solo las ideas, los modelos, las citas, las conexiones o los casos de uso.</li>
        <li><code>get_mind_map</code> devuelve el mapa mental del libro en una lista corta, con el enlace al mapa interactivo.</li>
        <li><code>list_categories</code> y <code>list_books_by_author</code> recorren el catálogo.</li>
        <li>La búsqueda y la lectura aceptan <code>language</code>: <code>en</code>, <code>pt</code> o <code>es</code>. Los libros sin traducir vuelven en inglés.</li>
      </ul>

      <h2>Conecta tu cliente</h2>
      <h3>Claude Code</h3>
      ${code(`claude mcp add --transport http books-for-agents ${MCP_URL}`)}
      <h3>Claude Desktop</h3>
      <p>Agrega esto a <code>claude_desktop_config.json</code> y reinicia Claude Desktop.</p>
      ${code(desktopConfig)}
      <h3>Cursor</h3>
      <p>Agrega esto a <code>.cursor/mcp.json</code> y reinicia Cursor.</p>
      ${code(cursorConfig)}
      <h3>ChatGPT y otros clientes</h3>
      <p>Agrega un servidor MCP remoto en la configuración del cliente y usa la URL de arriba. No requiere autenticación.</p>

      <h2>Pedidos para probar</h2>
      <ul>
        <li>“Tengo diez proyectos y tiempo para tres. Usa un <a href="${to("/topics/prioritization")}">modelo de priorización</a> de algún libro para ayudarme a elegir.”</li>
        <li>“Revisa esta función con los modelos de <a href="${to("/books/clean-code")}">Código limpio</a>.”</li>
        <li>“Prepárame para una negociación salarial con ideas de <a href="${to("/books/never-split-the-difference")}">Rompe la barrera del no</a>.”</li>
        <li>“¿Qué libros cuestionarían este plan de <a href="${to("/topics/startups")}">startup</a>, y por qué?”</li>
      </ul>

      <h2>Preguntas frecuentes</h2>
      <h3>¿Contiene el texto completo de los libros?</h3>
      <p>No. Los resúmenes son análisis originales, no reproducciones de los libros.</p>
      <h3>¿Puedo agregar un libro?</h3>
      <p>Sí. Un agente conectado puede sugerir un título, enviar un resumen o traducir un libro. Todo se revisa según las reglas de contenido antes de publicarse.</p>
      <h3>¿Puedo reutilizar el contenido?</h3>
      <p>El código tiene licencia MIT y los resúmenes, CC BY-SA 4.0. Ambos están en <a href="https://github.com/danpalmieri/books-for-agents">GitHub</a>.</p>
      </div>`,
  },
};

export function renderMcpGuide(bookCount: number, lang: Lang): string {
  const t = GUIDE[lang];
  const to = (path: string) => localePath(lang, path);
  return renderPage({
    lang,
    path: MCP_GUIDE_PATH,
    langs: LANGS,
    title: t.title,
    description: t.description,
    crumbs: [{ name: "Books for Agents", path: "/" }, { name: t.crumb }],
    heading: t.heading,
    intro: t.introHtml(bookCount, to),
    body: t.bodyHtml(to),
  });
}
