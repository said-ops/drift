import { gzipSync } from "node:zlib";
import { createServer, defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { pages, render } from "./content/pages.js";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

function pageHtml(template, path, renderShell) {
  return render(template, path).replace(
    '<div id="root"></div>',
    () => '<div id="root">' + renderShell(path) + "</div>",
  );
}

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
          const { renderShell } = await server.ssrLoadModule("/src/render.jsx");
          res.end(
            await server.transformIndexHtml(
              path,
              pageHtml(html, path, renderShell),
            ),
          );
        } catch (err) {
          next(err);
        }
      });
    },
    async writeBundle({ dir }, bundle) {
      for (const name of Object.keys(bundle)) {
        if (name.endsWith(".wasm")) {
          const file = join(dir, name);
          writeFileSync(file + ".gz", gzipSync(readFileSync(file)));
        }
      }
      const renderer = await createServer({
        configFile: false,
        cacheDir: "../node_modules/.vite-prerender",
        root: "client",
        plugins: [react()],
        server: { middlewareMode: true, hmr: false, watch: null },
      });
      try {
        const { renderShell } = await renderer.ssrLoadModule("/src/render.jsx");
        const template = readFileSync(join(dir, "index.html"), "utf8");
        const routes = ["/", ...Object.keys(pages)];
        const origin = process.env.SITE_URL
          ? new URL(process.env.SITE_URL).origin
          : null;
        for (const path of routes) {
          const out = join(dir, path);
          mkdirSync(out, { recursive: true });
          const html = pageHtml(template, path, renderShell);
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
      } finally {
        await renderer.close();
      }
    },
  };
}
export default defineConfig({
  root: "client",
  optimizeDeps: { exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/core"] },
  appType: "mpa",
  plugins: [react(), tailwindcss(), staticPages()],
  server: { proxy: { "/api": "http://127.0.0.1:3000" } },
});
