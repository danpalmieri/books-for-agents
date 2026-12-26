import { renderDocument } from "./layout.js";

export function renderNotFoundPage(): string {
  return renderDocument({
    head: `<meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Page not found | Books for Agents</title>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500&family=Libre+Caslon+Condensed&display=swap">
  <link rel="stylesheet" href="/site.css">`,
    body: `<main id="main">
    <div class="band lost">
      <div class="in">
        <h1>This one is not on the shelf</h1>
        <p class="intro">The page or book you asked for does not exist here yet.</p>
        <p class="acts"><a class="btn" href="/books">Browse all books</a></p>
      </div>
    </div>
  </main>`,
  });
}
