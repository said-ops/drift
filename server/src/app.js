import { media } from "./media.js";
import express from "express";
import { fileURLToPath } from "node:url";
import { health } from "./routes/health.js";

export const app = express();
app.use("/api", express.json({ limit: "4kb" }), media);
app.get("/api/health", health);
app.use(
  express.static(fileURLToPath(new URL("../../client/dist/", import.meta.url))),
);
