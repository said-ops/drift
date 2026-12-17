import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { pages, render } from "./content/pages.js";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

function staticPages() {
  return {
    name: "drift-pages",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url.split("?")[0];
        if (!Object.hasOwn(pages, path) && path !== "/") {
          if (Object.hasOwn(pages, path + "/")) {
            res.writeHead(301, { Location: path + "/" });
            return res.end();
          }
          return next();
        }
        try {
          const html = readFileSync(
            join(server.config.root, "index.html"),
            "utf8",
          );
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(await server.transformIndexHtml(path, render(html, path)));
        } catch (err) {
          next(err);
        }
      });
    },
    writeBundle({ dir }) {
      const template = readFileSync(join(dir, "index.html"), "utf8");
      const routes = ["/", ...Object.keys(pages)];
      const origin = process.env.SITE_URL
        ? new URL(process.env.SITE_URL).origin
        : null;
      for (const path of routes) {
        const out = join(dir, path);
        mkdirSync(out, { recursive: true });
        const html = render(template, path);
        writeFileSync(
          join(out, "index.html"),
          origin
            ? html.replace(
                "</head>",
                '<link rel="canonical" href="' + origin + path + '"></head>',
              )
            : html,
        );
      }
      if (origin) {
        writeFileSync(
          join(dir, "sitemap.xml"),
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
            routes
              .map((path) => "<url><loc>" + origin + path + "</loc></url>")
              .join("") +
            "</urlset>",
        );
        writeFileSync(
          join(dir, "robots.txt"),
          "User-agent: *\nDisallow: /api/\nSitemap: " +
            origin +
            "/sitemap.xml\n",
        );
      }
    },
  };
}
export default defineConfig({
  root: "client",
  appType: "mpa",
  plugins: [react(), tailwindcss(), staticPages()],
  server: { proxy: { "/api": "http://127.0.0.1:3000" } },
});
