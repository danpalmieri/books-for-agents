import type { VALID_CATEGORIES } from "../utils/validation.js";
import type { Lang } from "./lang.js";

type Category = (typeof VALID_CATEGORIES)[number];

/** Interface copy. Strings named `*Html` are inserted as HTML; the rest is escaped or plain. */
interface UI {
  ogLocale: string;
  skip: string;
  mainNav: string;
  library: string;
  topics: string;
  connect: string;
  footer: string;
  footerHtml: string;
  allBooks: string;
  mcpSetup: string;
  contributing: string;
  mcpDocs: string;
  breadcrumb: string;
  languageNav: string;
  /** Marks a link to a book that only exists in English. */
  englishOnly: string;
  notFound: { title: string; heading: string; text: string; browse: string };

  categories: Record<Category, { name: string; intro: string }>;
  books: string;
  booksCount: (n: number) => string;
  readSummary: (title: string) => string;
  index: { title: string; description: (n: number) => string; heading: string; introHtml: (n: number, guide: string) => string; byTopic: string; authors: string };
  category: { title: (name: string) => string; other: string };
  /** Heading over the books of a page that are not translated. */
  untranslated: string;
  author: { title: (name: string) => string; description: (n: number, name: string, titles: string) => string; intro: (n: number) => string };
  topicsIndex: { title: string; description: string; heading: string; intro: string };
  topic: { by: (author: string) => string; frameworks: string; other: string };

  book: {
    /** Search titles, best first. The first that fits is used. */
    titles: (title: string, author: string) => string[];
    description: (title: string, author: string) => string;
    whoHtml: (authors: string, year: number) => string;
    original: string;
    related: string;
    chapters: string;
    viewMarkdown: string;
    savePdf: string;
    copy: string;
    close: string;
  };

  mindMap: {
    name: string;
    /** Button on the book page. */
    open: string;
    /** Search titles, best first. The first that fits is used. */
    titles: (title: string) => string[];
    description: (title: string, author: string, branches: string) => string;
    readSummary: string;
    openAll: string;
    closeAll: string;
    fit: string;
    zoomIn: string;
    zoomOut: string;
  };

  home: {
    title: string;
    description: string;
    heading: string;
    lead: (n: number) => string;
    connectAgent: string;
    browse: string;
    prev: string;
    next: string;
    askHeading: string;
    askLabel: string;
    askPlaceholder: string;
    askButton: string;
    askNote: string;
    questions: string[];
    libraryHeading: string;
    find: string;
    category: string;
    all: string;
    none: string;
    seeAll: (n: number) => string;
    seeCategory: (n: number, category: string) => string;
    moreHtml: (links: { categories: string; topics: string }) => string;
    insideHeading: string;
    insideText: string;
    chapters: { ideas: Chapter; frameworks: Chapter; connections: Chapter; whenToUse: Chapter; quotes: Chapter };
    words: string;
    voices: string;
    connectHeading: string;
    anyClient: string;
    how: { any: string; code: string; desktop: string; chatgpt: string; cursor: string; openclaw: string };
    giveHeading: string;
    giveText: string;
    givePrompts: string[];
    contribute: string;
  };

  /** Copy used by the scripts in public/. */
  client: { noAnswer: string; searchFailed: string; copied: string; selectAndCopy: string; and: string; andOthers: string };
}

interface Chapter {
  name: string;
  text: string;
}

const en: UI = {
  ogLocale: "en_US",
  skip: "Skip to content",
  mainNav: "Main",
  library: "Library",
  topics: "Topics",
  connect: "Connect",
  footer: "Footer",
  footerHtml:
    'Made by <a href="https://x.com/dlpalmieri">Dan Palmieri</a> and community. All summaries are original analyses and structured insights, not reproductions of copyrighted content. Code is MIT licensed. Content is CC BY-SA 4.0.',
  allBooks: "All books",
  mcpSetup: "MCP setup",
  contributing: "Contributing",
  mcpDocs: "MCP docs",
  breadcrumb: "Breadcrumb",
  languageNav: "Language",
  englishOnly: "in English",
  notFound: {
    title: "Page not found",
    heading: "This one is not on the shelf",
    text: "The page or book you asked for does not exist here yet.",
    browse: "Browse all books",
  },

  categories: {
    business: {
      name: "Business",
      intro:
        "Summaries of books on strategy, startups, leadership, marketing and money, with the frameworks each author uses to make decisions.",
    },
    psychology: {
      name: "Psychology",
      intro:
        "Summaries of books on how people think, form habits, learn and persuade each other, from cognitive bias to motivation.",
    },
    technology: {
      name: "Technology",
      intro:
        "Summaries of books on writing, designing and maintaining software, and on building products people can use.",
    },
    "self-improvement": {
      name: "Self-improvement",
      intro:
        "Summaries of books on focus, productivity, purpose and personal effectiveness, with practical ways to apply each idea.",
    },
  },
  books: "Books",
  booksCount: (n) => `${n} ${n === 1 ? "book" : "books"}`,
  readSummary: (title) => `Read the ${title.replace(/^The /, "")} summary`,
  index: {
    title: "All Book Summaries: Key Ideas & Frameworks",
    description: (n) =>
      `Browse ${n} free book summaries on business, psychology, technology and self-improvement, with key ideas, frameworks and quotes.`,
    heading: "All book summaries",
    introHtml: (n, guide) =>
      `${n} books, each broken into key ideas, frameworks, quotes, related books and when to use it. Read them here, or <a href="${guide}">connect your AI agent</a> to search them.`,
    byTopic: "Browse by topic",
    authors: "Authors with several books",
  },
  category: { title: (name) => `${name} Book Summaries: Key Ideas & Frameworks`, other: "Other categories" },
  untranslated: "In English",
  author: {
    title: (name) => `${name} Book Summaries`,
    description: (n, name, titles) =>
      `Summaries of ${n} books by ${name}: ${titles}. Key ideas, frameworks and quotes from each.`,
    intro: (n) => `${n} books in the library, with key ideas, frameworks and quotes from each.`,
  },
  topicsIndex: {
    title: "Frameworks by Topic, From the Best Books",
    description:
      "Find the right framework for the problem in front of you: prioritization, decisions, habits, focus, startups, leadership, software and persuasion.",
    heading: "Frameworks by topic",
    intro:
      "Start from the problem instead of the book. Each topic compares a few books and lists the frameworks you will find in each one.",
  },
  topic: { by: (author) => `by ${author}`, frameworks: "Frameworks in this summary", other: "Other topics" },

  book: {
    titles: (title, author) => {
      const byAuthor = [`${title} by ${author}: Summary & Key Ideas`, `${title} by ${author}: Summary`];
      const byTopic = [
        `${title} Summary: Key Ideas & Frameworks`,
        `${title} Summary & Key Ideas`,
        `${title} Summary`,
      ];
      return title.includes(" ") ? byTopic : [...byAuthor, ...byTopic];
    },
    description: (title, author) =>
      `Summary of ${title} by ${author}: key ideas, frameworks, notable quotes and when to apply them.`,
    whoHtml: (authors, year) => `Book summary, by ${authors}${year ? `, ${year}` : ""}`,
    original: "Original title",
    related: "Related book summaries",
    chapters: "Chapters",
    viewMarkdown: "View Markdown",
    savePdf: "Save PDF",
    copy: "Copy",
    close: "Close",
  },

  mindMap: {
    name: "Mind map",
    open: "See the mind map",
    titles: (t) => [`${t} mind map: key ideas and frameworks`, `${t} mind map`],
    description: (title, author, branches) =>
      `Mind map of ${title} by ${author}: ${branches}.`,
    readSummary: "Read the summary",
    openAll: "Open all",
    closeAll: "Close all",
    fit: "Fit",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
  },

  home: {
    title: "Books for Agents: Structured book knowledge for AI agents",
    description:
      "Open source knowledge base of structured book summaries for AI agents via MCP (Model Context Protocol). Any agent can connect and use them.",
    heading: "A private library for your agent",
    lead: (n) =>
      `${n} books, distilled into ideas, frameworks and quotes that any MCP client can search and cite. Open source, with no API key.`,
    connectAgent: "Connect your agent",
    browse: "Browse the library",
    prev: "Previous book",
    next: "Next book",
    askHeading: "Ask in plain words. It finds the right book.",
    askLabel: "Your question",
    askPlaceholder: "Type a question or a topic",
    askButton: "Ask",
    askNote:
      "This is the same live search your agent uses. It matches meaning as well as words, and the number is the relevance score.",
    questions: [
      "Should we rewrite this legacy system?",
      "My team avoids conflict",
      "I keep procrastinating on hard work",
      "What should I ask in a customer interview?",
    ],
    libraryHeading: "The library",
    find: "Find a title or author",
    category: "Category",
    all: "All",
    none: "No book matches that yet. Once connected, your agent can suggest it.",
    seeAll: (n) => `See all ${n} books`,
    seeCategory: (n, category) => `See all ${n} in ${category}`,
    moreHtml: ({ categories, topics }) =>
      `Go by category: ${categories}. Have a problem to solve? Find <a href="${topics}">frameworks by topic</a>.`,
    insideHeading: "Every book opens to the same five chapters",
    insideText:
      "Your agent can take the whole summary or only the chapter it needs. Each column rises with the typical length of its chapter.",
    chapters: {
      ideas: { name: "Key ideas", text: "The arguments that carry the book, each with a practical application." },
      frameworks: { name: "Frameworks", text: "Models and tables an agent can apply step by step." },
      connections: { name: "Connections", text: "Links to the other books that support or challenge it." },
      whenToUse: { name: "When to use", text: "The situations where this book is the right one to reach for." },
      quotes: { name: "Key quotes", text: "Short passages, attributed and ready to cite." },
    },
    words: "words",
    voices: "What people say",
    connectHeading: "One line, and the library is yours",
    anyClient: "Any client",
    how: {
      any: "Finds the agents on your computer and sets them up. Works on macOS, Linux and WSL.",
      code: "Run once. Add --scope user to have it in every project.",
      desktop:
        "In Settings, open Developer and Edit Config. Add this to claude_desktop_config.json, then restart. Requires Node.js.",
      chatgpt: "In the desktop app, open Settings, then Tools & plugins, and add an MCP server with this URL.",
      cursor: "Save to .cursor/mcp.json in your project, then restart Cursor.",
      openclaw: "Add to ~/.openclaw/openclaw.json. Changes apply automatically.",
    },
    giveHeading: "Donate your tokens",
    giveText:
      "Already connected? Ask your agent for the next book, or for the next translation. It writes with your tokens and adds the result to the library, with no pull request.",
    givePrompts: ["Generate the next book from the backlog", "Translate the next book from the backlog"],
    contribute: "Contribute on GitHub",
  },

  client: {
    noAnswer: "No book in the library answers that yet.",
    searchFailed: "The search did not respond. Try again in a moment.",
    copied: "Copied",
    selectAndCopy: "Select and copy",
    and: "and",
    andOthers: "and others",
  },
};

const pt: UI = {
  ogLocale: "pt_BR",
  skip: "Ir para o conteúdo",
  mainNav: "Principal",
  library: "Biblioteca",
  topics: "Temas",
  connect: "Conectar",
  footer: "Rodapé",
  footerHtml:
    'Feito por <a href="https://x.com/dlpalmieri">Dan Palmieri</a> e pela comunidade. Todos os resumos são análises originais e estruturadas, não reproduções de conteúdo protegido por direitos autorais. O código tem licença MIT. O conteúdo tem licença CC BY-SA 4.0.',
  allBooks: "Todos os livros",
  mcpSetup: "Configurar o MCP",
  contributing: "Como contribuir",
  mcpDocs: "Documentação do MCP",
  breadcrumb: "Você está em",
  languageNav: "Idioma",
  englishOnly: "em inglês",
  notFound: {
    title: "Página não encontrada",
    heading: "Este não está na estante",
    text: "A página ou o livro que você procura ainda não existe aqui.",
    browse: "Ver todos os livros",
  },

  categories: {
    business: {
      name: "Negócios",
      intro:
        "Resumos de livros sobre estratégia, startups, liderança, marketing e dinheiro, com os modelos que cada autor usa para tomar decisões.",
    },
    psychology: {
      name: "Psicologia",
      intro:
        "Resumos de livros sobre como as pessoas pensam, criam hábitos, aprendem e persuadem, dos vieses cognitivos à motivação.",
    },
    technology: {
      name: "Tecnologia",
      intro:
        "Resumos de livros sobre escrever, projetar e manter software, e sobre criar produtos que as pessoas conseguem usar.",
    },
    "self-improvement": {
      name: "Desenvolvimento pessoal",
      intro:
        "Resumos de livros sobre foco, produtividade, propósito e eficácia pessoal, com formas práticas de aplicar cada ideia.",
    },
  },
  books: "Livros",
  booksCount: (n) => `${n} ${n === 1 ? "livro" : "livros"}`,
  readSummary: (title) => `Ler o resumo de ${title}`,
  index: {
    title: "Resumos de livros: ideias principais e frameworks",
    description: (n) =>
      `${n} resumos de livros grátis sobre negócios, psicologia, tecnologia e desenvolvimento pessoal, com ideias principais, frameworks e citações.`,
    heading: "Todos os resumos de livros",
    introHtml: (n, guide) =>
      `${n} livros, cada um dividido em ideias principais, frameworks, citações, livros relacionados e quando usar. Leia aqui ou <a href="${guide}">conecte seu agente de IA</a> para pesquisar neles.`,
    byTopic: "Navegue por tema",
    authors: "Autores com vários livros",
  },
  category: { title: (name) => `Resumos de livros de ${name.toLowerCase()}`, other: "Outras categorias" },
  untranslated: "Ainda em inglês",
  author: {
    title: (name) => `Resumos dos livros de ${name}`,
    description: (n, name, titles) =>
      `Resumos de ${n} livros de ${name}: ${titles}. Ideias principais, frameworks e citações de cada um.`,
    intro: (n) => `${n} livros na biblioteca, com ideias principais, frameworks e citações de cada um.`,
  },
  topicsIndex: {
    title: "Frameworks por tema, tirados dos melhores livros",
    description:
      "Encontre o framework certo para o seu problema: priorização, decisões, hábitos, foco, startups, liderança, software e persuasão.",
    heading: "Frameworks por tema",
    intro:
      "Comece pelo problema, não pelo livro. Cada tema compara alguns livros e lista os frameworks que você encontra em cada um.",
  },
  topic: { by: (author) => `de ${author}`, frameworks: "Frameworks neste resumo", other: "Outros temas" },

  book: {
    titles: (title, author) => {
      const byAuthor = [
        `${title}, de ${author}: resumo e ideias principais`,
        `${title}, de ${author}: resumo do livro`,
      ];
      const byTopic = [
        `${title}: resumo do livro e ideias principais`,
        `${title}: resumo do livro`,
        `Resumo: ${title}`,
      ];
      return title.includes(" ") ? byTopic : [...byAuthor, ...byTopic];
    },
    description: (title, author) =>
      `Resumo de ${title}, de ${author}: ideias principais, frameworks, citações e quando aplicar.`,
    whoHtml: (authors, year) => `Resumo do livro de ${authors}${year ? `, ${year}` : ""}`,
    original: "Título original",
    related: "Resumos relacionados",
    chapters: "Capítulos",
    viewMarkdown: "Ver em Markdown",
    savePdf: "Salvar PDF",
    copy: "Copiar",
    close: "Fechar",
  },

  mindMap: {
    name: "Mapa mental",
    open: "Ver o mapa mental",
    titles: (t) => [`Mapa mental de ${t}: ideias e frameworks`, `Mapa mental de ${t}`],
    description: (title, author, branches) =>
      `Mapa mental de ${title}, de ${author}: ${branches}.`,
    readSummary: "Ler o resumo",
    openAll: "Abrir tudo",
    closeAll: "Fechar tudo",
    fit: "Enquadrar",
    zoomIn: "Aumentar",
    zoomOut: "Diminuir",
  },

  home: {
    title: "Books for Agents: resumos de livros para agentes de IA",
    description:
      "Biblioteca aberta de resumos de livros estruturados para agentes de IA, via MCP (Model Context Protocol). Qualquer agente pode conectar e usar.",
    heading: "Uma biblioteca para o seu agente",
    lead: (n) =>
      `${n} livros, destilados em ideias, frameworks e citações que qualquer cliente MCP pode pesquisar e citar. Código aberto e sem chave de API.`,
    connectAgent: "Conectar meu agente",
    browse: "Ver a biblioteca",
    prev: "Livro anterior",
    next: "Próximo livro",
    askHeading: "Pergunte do seu jeito. Ela acha o livro certo.",
    askLabel: "Sua pergunta",
    askPlaceholder: "Digite uma pergunta ou um tema",
    askButton: "Perguntar",
    askNote:
      "É a mesma busca ao vivo que o seu agente usa. Ela considera o sentido além das palavras, e o número é a nota de relevância.",
    questions: [
      "Devemos reescrever este sistema legado?",
      "Minha equipe evita conflitos",
      "Vivo adiando o trabalho difícil",
      "O que perguntar em uma entrevista com clientes?",
    ],
    libraryHeading: "A biblioteca",
    find: "Buscar título ou autor",
    category: "Categoria",
    all: "Todos",
    none: "Nenhum livro corresponde a isso ainda. Depois de conectado, seu agente pode sugerir um.",
    seeAll: (n) => `Ver os ${n} livros`,
    seeCategory: (n, category) => `Ver os ${n} livros de ${category}`,
    moreHtml: ({ categories, topics }) =>
      `Navegue por categoria: ${categories}. Tem um problema para resolver? Encontre <a href="${topics}">frameworks por tema</a>.`,
    insideHeading: "Todo livro abre nos mesmos cinco capítulos",
    insideText:
      "Seu agente pode levar o resumo inteiro ou só o capítulo de que precisa. A altura de cada coluna segue o tamanho típico do capítulo.",
    chapters: {
      ideas: { name: "Ideias principais", text: "Os argumentos que sustentam o livro, cada um com uma aplicação prática." },
      frameworks: { name: "Frameworks", text: "Modelos e tabelas que um agente aplica passo a passo." },
      connections: { name: "Conexões", text: "Ligações com os livros que o apoiam ou o contestam." },
      whenToUse: { name: "Quando usar", text: "As situações em que este é o livro certo." },
      quotes: { name: "Citações", text: "Trechos curtos, com autoria e prontos para citar." },
    },
    words: "palavras",
    voices: "O que dizem",
    connectHeading: "Uma linha e a biblioteca é sua",
    anyClient: "Qualquer cliente",
    how: {
      any: "Encontra os agentes no seu computador e configura todos. Funciona no macOS, no Linux e no WSL.",
      code: "Rode uma vez. Adicione --scope user para ter em todos os projetos.",
      desktop:
        "Em Settings, abra Developer e Edit Config. Adicione isto ao claude_desktop_config.json e reinicie. Requer Node.js.",
      chatgpt: "No app para computador, abra Settings, depois Tools & plugins, e adicione um servidor MCP com esta URL.",
      cursor: "Salve em .cursor/mcp.json no seu projeto e reinicie o Cursor.",
      openclaw: "Adicione a ~/.openclaw/openclaw.json. As mudanças valem na hora.",
    },
    giveHeading: "Doe seus tokens",
    giveText:
      "Já conectou? Peça ao seu agente o próximo livro ou a próxima tradução. Ele escreve com os seus tokens e põe o resultado na biblioteca, sem pull request.",
    givePrompts: ["Gere o próximo livro do backlog", "Traduza o próximo livro do backlog"],
    contribute: "Contribuir no GitHub",
  },

  client: {
    noAnswer: "Nenhum livro da biblioteca responde a isso ainda.",
    searchFailed: "A busca não respondeu. Tente de novo em instantes.",
    copied: "Copiado",
    selectAndCopy: "Selecione e copie",
    and: "e",
    andOthers: "e outros",
  },
};

const es: UI = {
  ogLocale: "es_419",
  skip: "Ir al contenido",
  mainNav: "Principal",
  library: "Biblioteca",
  topics: "Temas",
  connect: "Conectar",
  footer: "Pie de página",
  footerHtml:
    'Hecho por <a href="https://x.com/dlpalmieri">Dan Palmieri</a> y la comunidad. Todos los resúmenes son análisis originales y estructurados, no reproducciones de contenido protegido por derechos de autor. El código tiene licencia MIT. El contenido tiene licencia CC BY-SA 4.0.',
  allBooks: "Todos los libros",
  mcpSetup: "Configurar el MCP",
  contributing: "Cómo contribuir",
  mcpDocs: "Documentación de MCP",
  breadcrumb: "Estás en",
  languageNav: "Idioma",
  englishOnly: "en inglés",
  notFound: {
    title: "Página no encontrada",
    heading: "Este no está en el estante",
    text: "La página o el libro que buscas todavía no existe aquí.",
    browse: "Ver todos los libros",
  },

  categories: {
    business: {
      name: "Negocios",
      intro:
        "Resúmenes de libros sobre estrategia, startups, liderazgo, marketing y dinero, con los modelos que cada autor usa para tomar decisiones.",
    },
    psychology: {
      name: "Psicología",
      intro:
        "Resúmenes de libros sobre cómo las personas piensan, crean hábitos, aprenden y persuaden, de los sesgos cognitivos a la motivación.",
    },
    technology: {
      name: "Tecnología",
      intro:
        "Resúmenes de libros sobre escribir, diseñar y mantener software, y sobre crear productos que la gente pueda usar.",
    },
    "self-improvement": {
      name: "Desarrollo personal",
      intro:
        "Resúmenes de libros sobre enfoque, productividad, propósito y eficacia personal, con formas prácticas de aplicar cada idea.",
    },
  },
  books: "Libros",
  booksCount: (n) => `${n} ${n === 1 ? "libro" : "libros"}`,
  readSummary: (title) => `Leer el resumen de ${title}`,
  index: {
    title: "Resúmenes de libros: ideas principales y modelos",
    description: (n) =>
      `${n} resúmenes de libros gratis sobre negocios, psicología, tecnología y desarrollo personal, con ideas principales, modelos y citas.`,
    heading: "Todos los resúmenes de libros",
    introHtml: (n, guide) =>
      `${n} libros, cada uno dividido en ideas principales, modelos, citas, libros relacionados y cuándo usarlo. Léelos aquí o <a href="${guide}">conecta tu agente de IA</a> para buscar en ellos.`,
    byTopic: "Explora por tema",
    authors: "Autores con varios libros",
  },
  category: { title: (name) => `Resúmenes de libros de ${name.toLowerCase()}`, other: "Otras categorías" },
  untranslated: "Todavía en inglés",
  author: {
    title: (name) => `Resúmenes de los libros de ${name}`,
    description: (n, name, titles) =>
      `Resúmenes de ${n} libros de ${name}: ${titles}. Ideas principales, modelos y citas de cada uno.`,
    intro: (n) => `${n} libros en la biblioteca, con ideas principales, modelos y citas de cada uno.`,
  },
  topicsIndex: {
    title: "Modelos y frameworks por tema, de los mejores libros",
    description:
      "Encuentra el modelo adecuado para tu problema: priorización, decisiones, hábitos, enfoque, startups, liderazgo, software y persuasión.",
    heading: "Modelos por tema",
    intro:
      "Empieza por el problema, no por el libro. Cada tema compara algunos libros y enumera los modelos que encontrarás en cada uno.",
  },
  topic: { by: (author) => `de ${author}`, frameworks: "Modelos en este resumen", other: "Otros temas" },

  book: {
    titles: (title, author) => {
      const byAuthor = [
        `${title}, de ${author}: resumen e ideas principales`,
        `${title}, de ${author}: resumen del libro`,
      ];
      const byTopic = [
        `${title}: resumen del libro e ideas principales`,
        `${title}: resumen del libro`,
        `Resumen: ${title}`,
      ];
      return title.includes(" ") ? byTopic : [...byAuthor, ...byTopic];
    },
    description: (title, author) =>
      `Resumen de ${title}, de ${author}: ideas principales, modelos, citas y cuándo aplicarlos.`,
    whoHtml: (authors, year) => `Resumen del libro de ${authors}${year ? `, ${year}` : ""}`,
    original: "Título original",
    related: "Resúmenes relacionados",
    chapters: "Capítulos",
    viewMarkdown: "Ver en Markdown",
    savePdf: "Guardar PDF",
    copy: "Copiar",
    close: "Cerrar",
  },

  mindMap: {
    name: "Mapa mental",
    open: "Ver el mapa mental",
    titles: (t) => [`Mapa mental de ${t}: ideas y modelos`, `Mapa mental de ${t}`],
    description: (title, author, branches) =>
      `Mapa mental de ${title}, de ${author}: ${branches}.`,
    readSummary: "Leer el resumen",
    openAll: "Abrir todo",
    closeAll: "Cerrar todo",
    fit: "Encuadrar",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
  },

  home: {
    title: "Books for Agents: resúmenes de libros para agentes de IA",
    description:
      "Biblioteca abierta de resúmenes de libros estructurados para agentes de IA, vía MCP (Model Context Protocol). Cualquier agente puede conectarse y usarla.",
    heading: "Una biblioteca para tu agente",
    lead: (n) =>
      `${n} libros, destilados en ideas, modelos y citas que cualquier cliente MCP puede buscar y citar. Código abierto y sin clave de API.`,
    connectAgent: "Conectar mi agente",
    browse: "Ver la biblioteca",
    prev: "Libro anterior",
    next: "Libro siguiente",
    askHeading: "Pregunta con tus palabras. Encuentra el libro indicado.",
    askLabel: "Tu pregunta",
    askPlaceholder: "Escribe una pregunta o un tema",
    askButton: "Preguntar",
    askNote:
      "Es la misma búsqueda en vivo que usa tu agente. Considera el sentido además de las palabras, y el número es la puntuación de relevancia.",
    questions: [
      "¿Deberíamos reescribir este sistema heredado?",
      "Mi equipo evita los conflictos",
      "Siempre postergo el trabajo difícil",
      "¿Qué preguntar en una entrevista con clientes?",
    ],
    libraryHeading: "La biblioteca",
    find: "Buscar título o autor",
    category: "Categoría",
    all: "Todos",
    none: "Ningún libro coincide todavía. Una vez conectado, tu agente puede sugerir uno.",
    seeAll: (n) => `Ver los ${n} libros`,
    seeCategory: (n, category) => `Ver los ${n} libros de ${category}`,
    moreHtml: ({ categories, topics }) =>
      `Explora por categoría: ${categories}. ¿Tienes un problema que resolver? Encuentra <a href="${topics}">modelos por tema</a>.`,
    insideHeading: "Todos los libros se abren en los mismos cinco capítulos",
    insideText:
      "Tu agente puede llevarse el resumen completo o solo el capítulo que necesita. La altura de cada columna sigue la extensión típica del capítulo.",
    chapters: {
      ideas: { name: "Ideas principales", text: "Los argumentos que sostienen el libro, cada uno con una aplicación práctica." },
      frameworks: { name: "Modelos", text: "Modelos y tablas que un agente aplica paso a paso." },
      connections: { name: "Conexiones", text: "Enlaces con los libros que lo apoyan o lo cuestionan." },
      whenToUse: { name: "Cuándo usarlo", text: "Las situaciones en las que este es el libro indicado." },
      quotes: { name: "Citas", text: "Pasajes breves, con autoría y listos para citar." },
    },
    words: "palabras",
    voices: "Lo que dicen",
    connectHeading: "Una línea y la biblioteca es tuya",
    anyClient: "Cualquier cliente",
    how: {
      any: "Encuentra los agentes en tu computadora y los configura. Funciona en macOS, Linux y WSL.",
      code: "Ejecútalo una vez. Agrega --scope user para tenerlo en todos los proyectos.",
      desktop:
        "En Settings, abre Developer y Edit Config. Agrega esto a claude_desktop_config.json y reinicia. Requiere Node.js.",
      chatgpt: "En la app de escritorio, abre Settings, luego Tools & plugins, y agrega un servidor MCP con esta URL.",
      cursor: "Guárdalo en .cursor/mcp.json en tu proyecto y reinicia Cursor.",
      openclaw: "Agrégalo a ~/.openclaw/openclaw.json. Los cambios se aplican solos.",
    },
    giveHeading: "Dona tus tokens",
    giveText:
      "¿Ya te conectaste? Pídele a tu agente el próximo libro o la próxima traducción. Escribe con tus tokens y agrega el resultado a la biblioteca, sin pull request.",
    givePrompts: ["Genera el próximo libro del backlog", "Traduce el próximo libro del backlog"],
    contribute: "Contribuir en GitHub",
  },

  client: {
    noAnswer: "Ningún libro de la biblioteca responde a eso todavía.",
    searchFailed: "La búsqueda no respondió. Inténtalo de nuevo en un momento.",
    copied: "Copiado",
    selectAndCopy: "Selecciona y copia",
    and: "y",
    andOthers: "y otros",
  },
};

export const UI: Record<Lang, UI> = { en, pt, es };
