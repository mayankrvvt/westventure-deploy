# West Ventures portal setup

Start at `/lead-portal`. Clients sign in at `/client/login` after activating an admin invitation. Internal login opens `/admin/portal`. The existing /admin/login also opens the portal. Staff can reach enquiries and careers from the admin header.

## Current local frontend and hosted API

The GitHub branch is [west-ventures-portal](https://github.com/mayankrvvt/westventure-deploy/tree/west-ventures-portal). The frontend reads the public Render URL from .env.development. No database password belongs in the frontend.

1. Install Node 22.12+ or 24. Open a terminal in the extracted project folder containing package.json.
2. Run the commands below. The middle command checks the database connection and browser origin. A sleeping free service may take a minute to respond.

```sh
npm ci
npm run connect-api -- https://west-ventures-portal-api.onrender.com
npm run dev -- --port 5173 --strictPort
```

Open [Lead Portal](http://localhost:5173/lead-portal). The hosted API must run the updated backend and have completed the migration before using the new portal flows.

## Set the two administrator passwords privately

Run `node backend/scripts/hash-admin-password.js` twice in the project folder. Type a different password each time. Input is hidden. Copy each complete output, including all dollar signs, into [Render Environment](https://dashboard.render.com/web/srv-dccfkm6tlv9c73cuun7g/env).

| Login | Render variable |
| --- | --- |
| sales@westventures.ca | ADMIN_PASSWORD_HASH |
| kc@westventures.ca | ADMIN_PASSWORD_HASH_2 |

Save and deploy. Never send passwords or hashes in chat. After an email password reset, that account uses the database hash instead of its initial Render hash.

## Email and deployment

For invitations, expiry reminders, password resets, and contact emails, privately configure RESEND_API_KEY and SMTP_FROM_EMAIL with a verified sender. Set CONTACT_TO_EMAIL if enquiries should go somewhere other than sales@westventures.ca. The free hosting plan limits ordinary SMTP. Local reset links must be opened on the machine running Vite. Verify actual delivery before inviting clients.

The Render service uses the portal branch, manual deployments and the WestVentures cluster in the West Ventures Portal Atlas project. The API uses a database-scoped account. Keep Atlas network access limited to the service's current outbound ranges. Check [API health](https://west-ventures-portal-api.onrender.com/api/health) after deployment. For a public launch, change CLIENT_URL to the permitted HTTPS origins and configure public/config.js with the API origin before rebuilding. The development URL does not affect production builds.

To run an entirely local API instead, override VITE_API_URL in .env.development.local with http://localhost:5050 and follow the alternative setup below.

## Alternative — run the complete project locally

Use Node 22.12+ or 24 and a MongoDB replica set. Invitation creation and activation use transactions. Back up existing production data before migration. From the extracted project directory run

```sh
npm ci
npm run build
cd backend
npm ci
cp -n .env.example .env
node scripts/hash-admin-password.js
```

Edit backend/.env locally. Never commit this file or upload it to a public web directory.

- Set MONGODB_URI, ADMIN_EMAIL and ADMIN_PASSWORD_HASH. Paste the generated scrypt hash unchanged. Use a strong initial admin password. The first successful admin email reset replaces the initial hash with a database hash.
- Set JWT_SECRET to a fresh random secret, for example the output of `openssl rand -hex 48`. Existing sessions must sign in again after this upgrade.
- For local single-server use set PORT=5050, SERVE_FRONTEND=true, CLIENT_URL=http://localhost:5050 and NODE_ENV=development. Leave public/config.js and VITE_API_URL empty for same-origin production builds.
- Set SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM_EMAIL and CONTACT_TO_EMAIL for reset links and enquiries. Invitation and reset links use the first CLIENT_URL origin. Use HTTPS for hosted frontends. Explicit localhost origins are allowed for local development. The generic reset response protects account privacy. Check delivery and backend logs.
- TRUST_PROXY_HOPS defaults to 0 for direct connections. Configure the actual trusted proxy count on managed hosting and restrict direct access so rate limits use the correct client IP.

From backend run the migration described below, then start the service. For a fresh database use

```sh
npm run migrate:client-portal
npm start
```

Open http://localhost:5050/lead-portal. For separate development servers run npm run dev from the project root and include http://localhost:5173 in CLIENT_URL.

## GoDaddy static hosting with a separate API

Deploy the backend to a Node host with the settings above. Set SERVE_FRONTEND=false and CLIENT_URL to the permitted HTTPS frontend origins, comma separated. Run the migration against that database. Check /api/health on the API host.

Extract the hosting ZIP into the domain document root. Keep .htaccess for direct navigation, merging existing rewrite rules if needed. Set window.WEST_VENTURES_API in config.js to the HTTPS backend origin without /api. Also update public/config.js for future builds. Only public frontend files belong in the web root.

## Database migration

Stop the old API and back up the database before running the migration. Export signed agreements to your offline archive before removing the legacy collection. With `MONGODB_URI` pointed at the intended database, run from `backend`:

```sh
npm run migrate:client-portal -- --drop-contracts --scrub-legacy-hr
```

The deployment runs `npm run migrate:client-portal` to initialize the new portal while retaining legacy agreements and HR source data. The cleanup flags above drop the offline-archived contracts collection and convert retained HR entries to numbered records after backup. The migration can be rerun.

- Existing client IDs, numbers, passwords, assigned services, leads, calendar entries and reports are preserved. Previously active or signed clients receive one calendar month from migration. Other legacy accounts start Expired and an admin can reactivate them. Clients sign in again after the upgrade.
- The migration seeds the client and HR counters, creates indexes, initializes access fields, and removes the legacy onboarding field. Legacy HR entries receive new EMP numbers and their free-text fields are erased. Preserve any required historical information in the offline backup.
- Legacy invoice placeholders are retained for recovery and copied to unpublished drafts with the original amount as a single line item and the original date as the initial due date. Review dates, tax, and line items before publishing.

## Workspace operation

- Use Create invitation link to create a client and copy a private link, or Send by email when mail delivery is configured. For a client already marked Invited, use Create new link in their workspace. Links expire after seven days, work once, and are replaced by the next link. Copy the link when it is shown. The server stores only its hash.
- Activation starts a calendar month of access. Extending adds one month to the existing deadline. Reactivation starts from the current date. A custom date includes that full UTC day. The access history is visible to admins.
- Keep the backend running continuously for reminders. It checks at startup and every 15 minutes, sends reminders inside the five-day window, and tracks successful deliveries per client and configured admin address. The API enforces the exact access deadline regardless of reminder timing.
- Invoices use CAD. Enter tax as a CAD amount. The portal calculates line totals and invoice totals. Clients see published invoices and can view, print, and download them.

- To delete a client and their portal records, open their workspace, choose **Permanently delete client**, and type the displayed client number. This also deletes their login, invoices, and retained portal agreements. Public enquiries are separate.

## Verification

Run `npm test` from `backend`. To also run the integration suite against a temporary database on a local replica set, use:

```sh
PORTAL_TEST_MONGO='mongodb://127.0.0.1:27017?replicaSet=portal' npm test
```

Port 51687 must be free. The test uses fictional addresses and intercepts outbound email. Verify live delivery with the configured sender before inviting clients.

## Optional persistent local database with Docker Compose

With Docker Desktop running, configure backend/.env as above, including the admin hash and JWT secret. From the project root run `docker compose up --build`. It uses the included dist build, starts a single-member MongoDB replica set on a private container network, runs the migration and serves the portal at http://localhost:5050/lead-portal. Rebuild dist with npm run build after frontend edits. This local option overrides MONGODB_URI and uses a named volume that survives ordinary docker compose down and restarts. Do not remove the volume if you need its records. The Compose configuration is for local development only. If the existing volume has legacy agreements, back them up, then run `docker compose run --rm portal npm run migrate:client-portal -- --drop-contracts --scrub-legacy-hr` before starting the portal again.

## Connecting a hosted MongoDB database

Use a dedicated Atlas database user scoped to the intended database. Allow network access from the backend host. Put the full connection URI, including the database name, into MONGODB_URI in the backend host's private environment settings. Keep credentials out of frontend files, chat and Git. Deploy the backend, run the migration and open its /api/health endpoint. It now pings MongoDB and reports database connected only after a successful response. Check SMTP separately. Do not use the local Compose configuration to deploy to Atlas.
