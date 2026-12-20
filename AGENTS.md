# Visual Syndicate

This repository contains the standalone full-stack site for a media collective in Bhubaneswar. Start at the repository root. The React app and Express API run together.

## Set up a clean checkout

Use Node.js 24 and npm. Run `npm ci` to install from the lockfile, then `npm test` and `npm run build`. These checks need no credentials or database service. Tests use temporary PostgreSQL databases via PGlite.

For a development session, run `npm run setup` once in the task workspace, then `npm run dev`. Setup creates a local random admin key in an ignored `.env` and preserves an existing file. Keep generated keys out of shared environment snapshots, commits and logs. Leave `DATABASE_URL` empty for local development. Avoid using production data or credentials for testing.

Open http://127.0.0.1:3000/ and check that `/api/catalog` returns JSON. The dev server uses Vite middleware, so refresh the page after edits. For a production build check, stop the dev server, run `npm run build`, then `npm start -- --host 127.0.0.1`. Run only one process per embedded database.

## Find the right files

Keep related code together. When a source file approaches 600–700 lines, look for a feature or component to move into its own file. See the debugging guide in README.md for the file map.

- `src/main.jsx` handles routing and catalogue loading. Public pages live in `src/pages/` and share components from `src/Page.jsx`. `src/ProductionLine.jsx` controls the homepage process animation and `src/ProductionScene.jsx` contains the illustration. Other transitions live in `src/motion.jsx` and `src/cinematic.jsx`.
- `src/Gear.jsx` switches between the collection and `src/Pairing.jsx`. `src/GearStage.jsx` controls both views. `src/gearMeshes.js` selects individual models, `src/meshes/assembly.js` mounts lenses and `src/turntable.js` renders both. Check touch and pointer controls when changing them.
- `src/Admin.jsx` manages the catalogue and inbox. `src/AdminEditor.jsx` handles forms and uploads. `src/catalog.js` provides initial content. Saved database entries take precedence. Preserve admin edits and the version check that prevents stale saves.
- `server/index.js` serves the site and API. See `server/api.js`, `server/studio.js`, `server/postgres.js` and `server/schema.sql` for authentication, validation and persistence. Uploads use `server/local-media.js`.
- `public/` contains the logo, posters and portfolio artwork. Keep the black, cream and gold styling, and retain the distinction between concept work and real projects.

## Verify changes

Run `npm test` and `npm run build` before handoff. For UI changes, check affected routes at phone and desktop widths, including keyboard navigation and reduced motion. Useful routes include `/#process`, `/projects`, `/devices`, `/team`, `/pricing`, `/contact` and `/admin`. For admin or enquiry changes, check unauthorized access and persistence using disposable test records.

The private hosted preview has separate storage. This checkout does not contain live enquiries, saved catalogue changes, uploads or credentials. Keep `.data/`, `.uploads/` and `.env` private. See README.md for production deployment and backup details.
