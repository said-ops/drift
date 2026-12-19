import express from "express";
import { fileURLToPath } from "node:url";
import { health } from "./routes/health.js";

// Static only. Every tool works on the visitor's device, so the
// server sends the built site and answers a health check, nothing else.
export const app = express();
// One address in search results: www and the old test domain move to
// the apex permanently, path and query intact.
export function canonicalHost(host = "") {
  const name = host.split(":")[0].toLowerCase();
  return name === "www.drifteditor.com" || name === "elkompaniet.biz" || name === "www.elkompaniet.biz"
    ? "drifteditor.com"
    : null;
}
app.use((req, res, next) => {
  const target = canonicalHost(req.headers.host);
  if (target) return res.redirect(301, `https://${target}${req.originalUrl}`);
  next();
});
app.get("/api/health", health);
const dist = fileURLToPath(new URL("../../client/dist/", import.meta.url));
app.get(/^\/assets\/ffmpeg-core-[\w-]+\.wasm$/, (req, res, next) => {
  res.vary("Accept-Encoding");
  if (req.acceptsEncodings("gzip") !== "gzip") return next();
  res.type("application/wasm").set("Content-Encoding", "gzip");
  res.sendFile(req.path.slice(1) + ".gz", {
    root: dist,
    maxAge: "1y",
    immutable: true,
  });
});
app.use(
  "/assets",
  express.static(dist + "assets", { immutable: true, maxAge: "1y" }),
);
app.use(express.static(dist));
