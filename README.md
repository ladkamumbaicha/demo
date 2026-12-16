# MBDPL Season 1 — client demo
Modified from the supplied React/Vite and Express project. All named players are illustrative only, not confirmed participants or endorsements. Dates and venues are placeholders. Six teams have ₹100,000 each; base ₹3,000. The first increment produces ₹4,000 or ₹5,000. Points are manually edited in Teams. Sold squads are derived from auction assignments. Reset restores auction purses and player availability, not fixtures or media.

## Local installation
1. Install Node.js 22 and npm. Extract the ZIP and open its root directory.
2. Run `npm install` from the root (npm workspaces).
3. Copy `.env.example` to `.env` in the root. Set a unique admin password (at least 12 characters) and random JWT secret (at least 32 characters; generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).
4. Create a MongoDB Atlas cluster, database user with read/write access to the demo database, and configure network access. Paste the Atlas connection string into MONGODB_URI, URL-encoding the password. Use a dedicated demo database; the app seeds a new season1 document automatically, without migrating the old TournamentState collection.
5. In Cloudinary, create or verify the **signed** image upload preset `mbdpl_uploads` under cloud `vtydpa6y`. Set permitted image formats and size limits in the preset. Enter API key and secret in `.env` only. Never commit `.env`.
6. Run `npm run api` in one terminal and `npm run dev` in another, both from the root. Open http://localhost:5173. Admin login uses your configured password. Without MongoDB, the public UI shows read-only sample data; admin writes are unavailable.
7. `npm run build` builds the frontend into client/dist. The development proxy forwards API calls to port 4000.

## Vercel deployment
Push the extracted root to a private Git repository, excluding secrets. Import it into Vercel as a single project, root directory the repository root, framework preset Other, Node 22, install command `npm install`, build `npm run build`, output `client/dist`. The included vercel.json routes API requests to the Express function. Add the environment variables from `.env.example` to the Vercel project settings (omit PORT). Configure Atlas network access for the deployment's egress; if using broad IP access for a demo, use strong credentials and a restricted database user, and tighten access for production. Deploy, then check `/api/health` and `/api/state` on your actual assigned domain. No live deployment was performed here. Frontend and API share the origin. Polling every 1.5 seconds replaces persistent sockets for serverless compatibility. Admin sessions are memory-only JWTs lasting four hours; reload requires sign-in. Gallery removal removes the database reference, not the Cloudinary asset; delete orphaned assets in Cloudinary console.

## Acceptance checks (run after configuration)
- Open two browsers; log in to one. Start auction, bid +1000 then +2000, sell and verify winning purse decreases by ₹6000 and player appears in squad. Verify second browser updates. Mark another unsold and advance. Reset with confirmation. Test over-budget rejection and unauthorized API writes.
- Add/edit/delete an available player, edit team standings, create/edit fixtures and live scores, publish/remove announcements, upload a gallery image and check MongoDB secure URL/public ID. Sold and active players cannot be deleted until reset.
- Check responsive navigation and install on HTTPS or localhost; verify icons and service worker. Offline shell is not an offline database.
- Run `npm run build` and inspect browser console. This delivery could not install npm dependencies because registry DNS was unavailable; no end-to-end database, Cloudinary, browser or Vercel test was possible. Treat as an unverified demo source release, not production-certified. Add distributed login rate limiting and more comprehensive API validation before public production use.
