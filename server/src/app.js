import express from "express";
import { fileURLToPath } from "node:url";
import { health } from "./routes/health.js";

// Static only. Every tool works on the visitor's device, so the
// server sends the built site and answers a health check, nothing else.
export const app = express();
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
