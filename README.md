# Drift

JavaScript scaffold for a YouTube video and Shorts downloader. The current page is a placeholder. Video processing and downloads are pending.

Use Node 24 and npm. Run `npm ci` followed by `npm run dev`. Open the local URL printed by Vite. Requests under `/api` proxy to Express on port 3000.

- `client/src` contains React components, download features and Tailwind styles.
- `server/src` contains the Express app, routes and tests.
- `.agents/skills` contains the project-specific Codex skills `drift-frontend` and `drift-ui-review`.

Run `npm test` to check the health endpoint. Run `npm run build` then `npm start` to serve the built client and API at http://127.0.0.1:3000.
