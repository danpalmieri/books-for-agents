import { LANGS, localePath } from "../i18n/lang.js";
import type { Lang } from "../i18n/lang.js";
import { UI } from "../i18n/ui.js";
import { renderDocument } from "./layout.js";

export function renderNotFoundPage(lang: Lang): string {
  const t = UI[lang].notFound;
  return renderDocument({
    lang,
    path: "/",
    langs: LANGS,
    head: `<meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${t.title} | Books for Agents</title>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500&family=Libre+Caslon+Condensed&display=swap">
  <link rel="stylesheet" href="/site.css">`,
    body: `<main id="main">
    <div class="band lost">
      <div class="in">
        <h1>${t.heading}</h1>
        <p class="intro">${t.text}</p>
        <p class="acts"><a class="btn" href="${localePath(lang, "/books")}">${t.browse}</a></p>
      </div>
    </div>
  </main>`,
  });
}
