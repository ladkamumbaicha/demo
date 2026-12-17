# MBDPL Season 1 — production auction portal

Public pages: Auction Room and Teams. Admin login unlocks player registration, photos, team editing and auction controls. No example players or fixtures are seeded. Six team names and ₹100,000 budgets are retained from the requested setup; edit names before the event if needed.

## Deployment
Use Node 22. Upload the contents of this archive to the GitHub repository root (api, client, server, package.json, vercel.json). In Vercel set Root Directory empty, Framework Other, Install Command `npm install`, Build Command `npm test && npm run build`, Output Directory `client/dist`. Deploy the latest commit. Do not select client as Root Directory: the backend is at api/index.js. The root package installs both workspaces and builds the client directly.

Set server environment variables from .env.example in Vercel. Use a MongoDB Atlas URI with explicit database name, a least-privilege database user and network access appropriate for your hosting setup. Rotate previously shared credentials; use a unique admin PIN/credential (preferably 12 or more characters) and JWT secret of at least 32 characters. Cloudinary variables are no longer required. Keep the exact existing MongoDB URI/database and state ID to preserve records; adding a database name to a previously unnamed URI may select a different database. Do not commit secrets. Redeploy after changes.

This release preserves season1-production. New photos are resized in the browser to at most 800 pixels and stored as separate MongoDB binary documents (maximum 200 KB each). Public photo URLs are content-addressed and cacheable. Existing external photo URLs remain visible but are not automatically migrated; replace those photos through the player editor before closing the old Cloudinary account. Removing or replacing a photo removes its player reference, not the stored binary; periodically review unreferenced images after backing up the database. Photos are public, so obtain consent. The server checks the WebP container envelope, not full image decoding.

## Local setup
Copy .env.example to .env, fill values, run npm install, npm test, npm run build. Run npm run api and npm run dev in separate terminals. Open the Vite URL. Production smoke test: /api/health should return database connected, /api/state should show six teams and no sample players. Log in, add a real player with a photo, save, reload on another device, bid and sell, verify purse and squad. Test on Chrome, Firefox, Safari and Edge including mobile. Verify MongoDB photo upload, retrieval and persistence with your own account.

## Long-term operations
Vercel functions are on demand, not a continuously running server. MongoDB persists records between invocations; polling synchronizes views. Maintain billing, quotas, database backups, domain renewals, monitoring and security updates. Review usage before large live events; the single state document has MongoDB size limits and polling consumes requests. No lifetime uptime guarantee. Keep a tested backup and restore process. The included GitHub workflow runs tests and production build on push. This package was not live deployed or tested against external services in the authoring environment.

## Verification
Six Node unit tests and JSX transpilation checked locally. The full Vite build and live MongoDB connection were blocked by unavailable dependencies and DNS. GitHub Actions additionally runs API smoke tests against a disposable local MongoDB and browser smoke tests on Chromium, Firefox and WebKit at desktop, tablet and mobile widths. These added CI tests have not yet been executed. Do not treat this as a certified production deployment.

## Admin PIN update
Set `ADMIN_PIN` in Vercel to your chosen PIN (preserve leading zero), and retain a private random `JWT_SECRET` of at least 32 characters. ADMIN_PIN overrides ADMIN_PASSWORD. Redeploy. Login is server verified and limited to ten attempts per 15-minute window across the league; a four-digit PIN is weak and should be replaced with a longer secret before public launch. The public display disables ordinary selection/context menus, not browser developer tools. Form fields remain editable. Existing MongoDB data is retained.

## Final release: admin setup
Import the separately supplied private Vercel environment file into Production environment variables (never GitHub). It contains your existing MongoDB URI, requested PIN with its leading zero, a newly generated JWT secret and the unchanged state ID. Delete any obsolete duplicate variables or replace them with the imported values. A new JWT secret invalidates previous admin sessions. Redeploy the latest commit after saving. Login displays backend errors directly. Use a longer private credential for public operation; the global rate limit may temporarily lock out legitimate admins after repeated failed attempts.

For a live non-destructive check, open `/api/health` and `/api/state`; then sign in using the configured admin credential. For an end-to-end live test, use a separate staging database and test players, not a real auction. GitHub Actions is the next full validation step; a green workflow is not proof that production Atlas credentials, DNS or Vercel settings are correct.
