# MBDPL Season 1 — Tournament Management Demo

A fresh React + Vite + Express + MongoDB + Socket.IO + PWA project for
Mira Bhayandar Darji Premier League Season 1.

## Demo access
- Admin PIN: `2468` (demo only; change before any real event)
- The frontend includes clearly-labelled sample data and local browser persistence,
  so the client can explore the demo immediately without a MongoDB account.
- When `VITE_API_URL` points to the server, the app loads/saves through the API.
- MongoDB is configured only on the server. Never put a MongoDB URI in a VITE_ variable.

## Run locally
1. Install Node.js 20 or newer.
2. Copy `server/.env.example` to `server/.env` and add your MongoDB URI.
3. In a terminal:
   ```bash
   cd server
   npm install
   npm run dev
   ```
4. In another terminal:
   ```bash
   cd client
   npm install
   npm run dev
   ```
5. Open the Vite URL shown in the terminal.

Without MongoDB configured, the API runs in demo mode and reports that database
persistence is unavailable. The browser demo remains usable with localStorage.

## Deploy for a temporary client demo
This is a full-stack app: deploy the `server` to a Node host and the `client` to
a static host, then set:
- server `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`
- client `VITE_API_URL` to the deployed server URL

A temporary public URL cannot be provisioned from this project alone: hosting
requires an account and environment-variable setup. Do not publish the demo PIN
as a real admin credential.

## Included modules
- Public tournament overview
- Teams and squad overview
- Player directory
- Fixtures and results
- Points table
- Live auction simulator with bid history
- Admin dashboard and editing for teams, players, fixtures, tournament settings
- Socket.IO event broadcast when MongoDB mode is enabled
- PWA manifest, service worker and install button

## Important demo limitations
- Sample teams, player names, match results, auction budgets and standings are fictional demo data.
- The live scoreboard is a demonstration control panel, not a verified official scoring feed.
- Change demo credentials, add operational safeguards and test on the event network before charging a client.
