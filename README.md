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
Nine Node unit tests and JSX transpilation checked locally. The full Vite build and live MongoDB connection were blocked by unavailable dependencies and DNS. GitHub Actions additionally runs API smoke tests against a disposable local MongoDB and browser smoke tests on Chromium, Firefox and WebKit at desktop, tablet and mobile widths. These added CI tests have not yet been executed. Do not treat this as a certified production deployment.

## Admin PIN update
Set `ADMIN_PIN` in Vercel to your chosen PIN (preserve leading zero), and retain a private random `JWT_SECRET` of at least 32 characters. ADMIN_PIN overrides ADMIN_PASSWORD. Redeploy. Login is server verified and limited to ten attempts per 15-minute window across the league; a four-digit PIN is weak and should be replaced with a longer secret before public launch. Normal text selection, mobile text-selection gestures and browser context menus are enabled. Form fields remain editable. Existing MongoDB data is retained.

## Final release: admin setup
Import the separately supplied private Vercel environment file into Production environment variables (never GitHub). It contains your existing MongoDB URI, requested PIN with its leading zero, a newly generated JWT secret and the unchanged state ID. Delete any obsolete duplicate variables or replace them with the imported values. A new JWT secret invalidates previous admin sessions. Redeploy the latest commit after saving. Login displays backend errors directly. Use a longer private credential for public operation; the global rate limit may temporarily lock out legitimate admins after repeated failed attempts.

For a live non-destructive check, open `/api/health` and `/api/state`; then sign in using the configured admin credential. For an end-to-end live test, use a separate staging database and test players, not a real auction. GitHub Actions is the next full validation step; a green workflow is not proof that production Atlas credentials, DNS or Vercel settings are correct.

## Live auction upgrade
- Visible pages request changes about every two seconds after the previous request completes. Background tabs poll about every 15 seconds, subject to browser throttling; returning to the page refreshes immediately. Unchanged revisions return HTTP 204 with no state body. The page never reloads automatically. MongoDB and Vercel usage still scales with connected viewers.
- Click Enable sound once on each viewing device. Original synthetic cricket bat strike plays for a bid, and bat strike plus simulated stadium applause for a sale. Muting is per page. Browser autoplay restrictions and suspended background audio apply. Initial load does not replay old events; a rolling 50-event feed catches recent changes, and queued audio is bounded to prevent stale playback.
- In the auction admin, select the full team name, enter the **total** bid in rupees (not an increment), and confirm. First bid can equal the opening price; later bids must exceed the current bid and fit within the purse. Confirm sold separately. Quick-fill buttons populate the input but do not place bids.
- Existing season state and photo URLs are retained. New event records are created on the next bid or sale; no data migration or reset is required. Recent bid display shows 12 entries; the stored bid history is retained.
- Browser checks include a two-tab auction update and custom-bid sale with sound initialization, using a disposable local database. These checks are supplied for CI and have not run locally because npm dependencies are unavailable.
- This update does not change the admin authentication requirement: ADMIN_PIN and JWT_SECRET (at least 32 characters) must be configured on the deployed Vercel environment. Never expose them in client code or GitHub.

## Photo recovery and player deletion update
Existing broken photo references do not prevent other player edits; new references must exist in MongoDB. Reupload a missing image in the editor or remove its reference. The upload checks that its public image endpoint responds before saving. Missing photos display initials. The original image cannot be recovered if its bytes are missing.
Admin → Players → Delete player (also in Edit). The deletion is authenticated, confirmed, revision-checked and atomic. Deleting a sold player returns its recorded sale price to the team purse, removes the player from the squad and retains prior bids/sales as history. Active players cannot be deleted until their auction is closed. Photo blobs are retained for deduplication; deletion removes the player record, not the blob. No database reset or environment variable changes are required.

## Broadcast layout (reference-inspired)
- Open `/?live=1` for the large public broadcast; use Exit zoom to return to navigation. No player groups or group filters are used.
- Admin can bring an available player by current roster number or exact name, or use Next player. Roster numbers follow current list order and can change after deletion. Clear stage is only allowed before any bid, or after the sale/unsold decision.
- Individual opening prices can be edited before auction; quick bids and custom totals still enforce team funds.
- The sold tracker reflects currently sold roster records, not deleted players. Team cards show spent, remaining and total funds. CSV export is Excel-compatible, not an XLSX file.
- Existing MongoDB state ID and collections are unchanged. This release does not import the reference site's data or authentication system, and does not implement group-based phases or separate team logins.
- Reference page structure was inspected, but its populated public view was unavailable because public read access was blocked. The design is an adaptation, not a pixel-exact reproduction.

## Simplified client auction desk (latest UI)

The public homepage has one visible action: **Admin Panel**. After a successful PIN login, the Auction desk opens directly. Use **Players** to add, edit or delete player records and **Teams** to edit franchise names and owners. Return to **Auction desk** to operate the auction.

1. Search an available player by roster number or name, choose the player, and click **Start selected player** (or **Start next available**).
2. Tap a full-name team row. The form suggests the opening price or a ₹1,000 increase if affordable. Quick buttons add ₹1,000, ₹2,000, ₹3,000 or ₹4,000 to the current bid; unaffordable increments are disabled. Custom totals remain available. Click **Confirm bid**. Public and admin team squads are shown one team per row.
3. Click **Sell** to sell to the recorded leading team at the current bid, or **Mark unsold**, and confirm the result. Select the next player. A player with an existing bid cannot be cleared or changed.

The right-hand column displays the latest price, team balances, player counts and recent bids. On smaller screens these sections stack below the controls. Sound is enabled from the admin header with one click (browser audio policy); the public screen is intentionally button-free apart from Admin Panel. Use **Open public screen** to show the live view on another screen. The reset control is tucked under Other controls and requires typing RESET; the existing server reset rule restores each purse to ₹100,000. It is disabled while a player is active.

No environment or database migration is needed for this UI-only update. Keep existing production credentials private. Local unit tests and syntax checks passed; browser integration checks are supplied but must run where dependencies and MongoDB are available.

### Public auction layout
The live auction stage is the first content section, followed by team purse, auction statistics, sold tracker, recent team bids and team squads. This order applies to the normal and broadcast views at all screen widths.

### Squad directory styling
Teams remain in a full-width vertical list. Each team shows a coloured outline monogram, full name, owner (if set), player count, spent and remaining purse, budget-used bar, and a numbered roster with photo, role and sale price. No team-colour background or catalogue tiles are used. Public section order and admin bidding remain unchanged.
