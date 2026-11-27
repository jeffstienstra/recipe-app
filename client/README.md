# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Local URL imports

Use Node.js 26.5.0 (`nvm use` from the repository root).
Install dependencies once with `npm ci --prefix server` and `npm ci --prefix client`
from the repository root.
Copy `server/.env.example` to `server/.env`, set `MONGO_URI` to a running MongoDB
instance, and replace `JWT_SECRET` with a random secret. The example MongoDB URL
requires MongoDB running locally; use your own connection URL otherwise.
Start the API with `cd server && npm run dev` from the repository root, using
your existing database environment configuration. In another terminal, start
the client with `cd client && npm run dev`.

The development scripts run the API on port 5001 and point the client at
`http://localhost:5001/api`, avoiding macOS AirPlay's use of port 5000.
Production startup and the client build's `VITE_BASE_URL` configuration are unchanged.

JWT signing and verification use `jose` instead of `jsonwebtoken`, whose
transitive dependency uses the `SlowBuffer` API removed in Node.js 26.
ESLint stays on the latest 9.x release because `eslint-plugin-react` does not
support ESLint 10.

Open the new-recipe modal, paste a public recipe-page URL, and click **Import
Recipe**. `POST /api/recipes/from-url` accepts `{ "url": "https://..." }` and
returns `{ "recipe": { ... } }` without saving. Review the prefilled fields,
then click **Save** to create the recipe and open its details page.
Recipe detail URLs use a title-based slug (e.g. `/recipe/lemon-garlic-pasta`),
generated server-side on create and regenerated when the title changes; the API
looks up recipes by slug or id, so old id-based links keep working. Run
`node scripts/backfillSlugs.js` from `server/` once to add slugs to existing recipes.
Ingredients use one ingredient per line when creating, editing, or importing
recipes. Commas within ingredients are preserved; blank lines are ignored when saving.
Sites without schema.org
Recipe JSON-LD return an error shown in the modal.

## Render deployment

Set environment variables in Render; your local `server/.env` is not deployed:

- Server: set `MONGO_URI` to your Atlas connection string using the database user's
  current credentials, and set `JWT_SECRET` to a separate random secret.
  Percent-encode special characters in the connection string's username/password.
  If Atlas reports `bad auth : authentication failed`, verify the database user
  under Atlas **Database Access** and update Render's `MONGO_URI`.
- Client: set `VITE_BASE_URL` to the deployed server's HTTPS URL, without `/api`.

Save the environment changes and redeploy. Render supplies the server's `PORT`;
port 10000 in deployment logs is normal.

The client static site needs a rewrite rule so client-side routes like
`/recipe/:id` serve the app (Redirects/Rewrites: source `/*`, destination
`/index.html`, action Rewrite). Without it, shared recipe links return an
empty response with no content type and phones prompt a file download.
