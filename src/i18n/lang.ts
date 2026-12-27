/** Languages of the site and the summaries. English is the original. */
export const LANGS = ["en", "pt", "es"] as const;
export type Lang = (typeof LANGS)[number];

export const TRANSLATION_LANGS = ["pt", "es"] as const;
export type TranslationLang = (typeof TRANSLATION_LANGS)[number];

export const LANG_NAMES: Record<Lang, { english: string; native: string }> = {
  en: { english: "English", native: "English" },
  pt: { english: "Brazilian Portuguese", native: "Português" },
  es: { english: "Latin American Spanish", native: "Español" },
};

export function isTranslationLang(value: unknown): value is TranslationLang {
  return TRANSLATION_LANGS.includes(value as TranslationLang);
}

/** URL path of a page in a language: English has no prefix. */
export function localePath(lang: Lang, path: string): string {
  if (lang === "en") return path;
  return path === "/" ? `/${lang}` : `/${lang}${path}`;
}

/** Split "/pt/books/x" into its language and the path every language shares. */
export function splitLocale(pathname: string): { lang: Lang; path: string } {
  const match = pathname.match(/^\/(pt|es)(\/.*)?$/);
  if (!match) return { lang: "en", path: pathname };
  return { lang: match[1] as TranslationLang, path: match[2] ?? "/" };
}

/** Fixed Markdown labels of a summary in each language. */
export const SUMMARY_LABELS: Record<
  Lang,
  {
    ideas: string;
    frameworks: string;
    quotes: string;
    connections: string;
    whenToUse: string;
    oneLiner: string;
    practical: string;
  }
> = {
  en: {
    ideas: "Key Ideas",
    frameworks: "Frameworks and Models",
    quotes: "Key Quotes",
    connections: "Connections with Other Books",
    whenToUse: "When to Use This Knowledge",
    oneLiner: "One-sentence summary",
    practical: "Practical application",
  },
  pt: {
    ideas: "Principais Ideias",
    frameworks: "Frameworks e Modelos",
    quotes: "Citações-Chave",
    connections: "Conexões com Outros Livros",
    whenToUse: "Quando Usar Este Conhecimento",
    oneLiner: "Resumo em uma frase",
    practical: "Aplicação prática",
  },
  es: {
    ideas: "Ideas Principales",
    frameworks: "Marcos y Modelos",
    quotes: "Citas Clave",
    connections: "Conexiones con Otros Libros",
    whenToUse: "Cuándo Usar Este Conocimiento",
    oneLiner: "Resumen en una frase",
    practical: "Aplicación práctica",
  },
};

/** For tool descriptions and error messages. */
export const SITE_LANGS_HINT = TRANSLATION_LANGS.map((l) => `"${l}" (${LANG_NAMES[l].english})`).join(", ");
