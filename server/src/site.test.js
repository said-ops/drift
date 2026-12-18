import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pages, render } from "../../content/pages.js";

test("every internal destination is built with a distinct title and description", () => {
  const template = readFileSync(
    new URL("../../client/index.html", import.meta.url),
    "utf8",
  );
  const routes = ["/", ...Object.keys(pages)];
  const titles = new Set(),
    descriptions = new Set();
  for (const path of routes) {
    const html = render(template, path);
    titles.add(html.match(/<title>(.*?)<\/title>/s)[1].trim());
    descriptions.add(html.match(/name="description"\s+content="([^"]+)"/)[1]);
    for (const [, url] of html.matchAll(/<a\s+[^>]*?href="(\/[^"]*)"/g))
      assert(routes.includes(url.split("#")[0]), url);
  }
  assert.equal(titles.size, routes.length);
  assert.equal(descriptions.size, routes.length);
});
test("the favicon references the shared SVG logo", () => {
  const client = new URL("../../client/", import.meta.url);
  const html = readFileSync(new URL("index.html", client), "utf8");
  assert.match(html, /rel="icon" href="\/drift.svg"/);
  assert.match(
    readFileSync(new URL("public/drift.svg", client), "utf8"),
    /<svg /,
  );
});

test("all pages request styles and restore the theme before the body", () => {
  const template = readFileSync(
    new URL("../../client/index.html", import.meta.url),
    "utf8",
  );
  for (const path of ["/", ...Object.keys(pages)]) {
    const [head] = render(template, path).split("</head>");
    assert.match(
      head,
      /<link rel="stylesheet" href="\/src\/styles\/global.css"/,
    );
    assert.match(head, /localStorage\.theme/);
    // The editor sheet too: imported from JavaScript it arrives after the
    // server HTML paints, and the editors flash unstyled.
    assert.match(head, /<link rel="stylesheet" href="\/src\/editor.css"/);
  }
});
