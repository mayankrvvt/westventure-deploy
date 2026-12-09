# West Ventures portal setup

Start at /lead-portal. Client login opens /client/login, registration opens /client/signup and internal login opens /admin/portal. The existing /admin/login also opens the portal. Staff can reach enquiries and careers from the admin header.

## Current local frontend and hosted API

The GitHub branch is [west-ventures-portal](https://github.com/mayankrvvt/westventure-deploy/tree/west-ventures-portal). The frontend reads the public Render URL from .env.development. No database password belongs in the frontend.

1. Install Node 22.12+ or 24. Open a terminal in the extracted project folder containing package.json.
2. Run the commands below. The middle command checks the database connection and browser origin. A sleeping free service may take a minute to respond.

```sh
npm ci
npm run connect-api -- https://west-ventures-portal-api.onrender.com
npm run dev -- --port 5173 --strictPort
```

Open [Lead Portal](http://localhost:5173/lead-portal). This version stores submissions and signatures in the hosted database. Use the separate sample walkthrough for fictional agreements.

## Set the two administrator passwords privately

Run `node backend/scripts/hash-admin-password.js` twice in the project folder. Type a different password each time. Input is hidden. Copy each complete output, including all dollar signs, into [Render Environment](https://dashboard.render.com/web/srv-dccfkm6tlv9c73cuun7g/env).

| Login | Render variable |
| --- | --- |
| sales@westventures.ca | ADMIN_PASSWORD_HASH |
| kc@westventures.ca | ADMIN_PASSWORD_HASH_2 |

Save and deploy. Never send passwords or hashes in chat. After an email password reset, that account uses the database hash instead of its initial Render hash.

## Email and deployment

For password resets and contact emails, privately configure RESEND_API_KEY and SMTP_FROM_EMAIL with a verified sender. Set CONTACT_TO_EMAIL if enquiries should go somewhere other than sales@westventures.ca. The free hosting plan limits ordinary SMTP. Local reset links must be opened on the machine running Vite. Verify actual delivery before inviting clients.

The Render service uses the portal branch, manual deployments and the WestVentures cluster in the West Ventures Portal Atlas project. The API uses a database-scoped account. Keep Atlas network access limited to the service's current outbound ranges. Check [API health](https://west-ventures-portal-api.onrender.com/api/health) after deployment. For a public launch, change CLIENT_URL to the permitted HTTPS origins and configure public/config.js with the API origin before rebuilding. The development URL does not affect production builds.

To run an entirely local API instead, override VITE_API_URL in .env.development.local with http://localhost:5050 and follow the alternative setup below.

## Alternative — run the complete project locally

Use Node 22.12+ or 24 and a MongoDB database. Back up existing production data before migration. From the extracted project directory run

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
- Set SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM_EMAIL and CONTACT_TO_EMAIL for reset links and enquiries. Reset links use the first CLIENT_URL origin. Use HTTPS for hosted frontends. Explicit localhost origins are allowed for local development. The generic reset response protects account privacy. Check delivery and backend logs.
- TRUST_PROXY_HOPS defaults to 0 for direct connections. Configure the actual trusted proxy count on managed hosting and restrict direct access before relying on the recorded IP.

From backend run

```sh
npm run migrate:client-portal
npm start
```

Open http://localhost:5050/lead-portal. For separate development servers run npm run dev from the project root and include http://localhost:5173 in CLIENT_URL.

## GoDaddy static hosting with a separate API

Deploy the backend to a Node host with the settings above. Set SERVE_FRONTEND=false and CLIENT_URL to the permitted HTTPS frontend origins, comma separated. Run the migration against that database. Check /api/health on the API host.

Extract the hosting ZIP into the domain document root. Keep .htaccess for direct navigation, merging existing rewrite rules if needed. Set window.WEST_VENTURES_API in config.js to the HTTPS backend origin without /api. Also update public/config.js for future builds. Only public frontend files belong in the web root.

## What changed

- LeadPortal.jsx and App.jsx expose both roles. ImageSlideshow.jsx removes the pause button. The existing arrows, dots, rotation and reduced-motion preference remain.
- ClientPortal.jsx handles registration, typed signing, welcome and returning login. Optional selections are listed on the agreement. With no selections, services remain to be confirmed. Only accounts with Staffing can submit staffing requests.
- ClientAdmin.jsx manages the five workspace sections. Use Refresh to load new signatures. New means signed within seven days. PDFs are generated on demand from stored agreements. The existing agreement wording is in backend/services/agreement.js. Have the business approve it before accepting real signatures. Earlier contracts without a company snapshot use the existing client record for that field.
- backend/routes, middleware and models enforce role and account ownership. Signed JWTs last eight hours and are held in tab session storage. Sign-out removes the local token. Password resets invalidate earlier sessions and expire after 30 minutes. Each internal account uses its own configured mailbox.
- Client numbers use an atomic counter. Failed registrations may leave gaps. The repeatable migration creates indexes, advances the counter without renumbering, initializes session versions and reconciles signed accounts. Services are stored on clients and signed agreements. ClientRecord stores the five categories.
- Dashboard responses omit account identity fields and replace registered names in free text. Staff should use client numbers and avoid identifying details, aliases or misspellings in notes. This is not a general personal-data detector.

## Checks before launch

Run npm test from backend. For the database integration test, run `PORTAL_TEST_MONGO=mongodb://127.0.0.1:27017 npm test` with a local MongoDB server and port 51687 free. It creates and removes a random test database. It checks reset token consumption without sending email.

Verify actual reset email delivery for both roles, proxy IP recording, the approved agreement text, PDF rendering for your clients' names and layouts on your target devices. The separate private walkthrough uses fictional data only. These ZIPs contain the real API integration.

## Optional persistent local database with Docker Compose

With Docker Desktop running, configure backend/.env as above, including the admin hash and JWT secret. From the project root run `docker compose up --build`. It uses the included dist build, starts MongoDB on a private container network, runs the migration and serves the portal at http://localhost:5050/lead-portal. Rebuild dist with npm run build after frontend edits. This local option overrides MONGODB_URI and uses a named volume that survives ordinary docker compose down and restarts. Do not remove the volume if you need its records. The Compose configuration is for local development only. Docker was unavailable in the test environment.

## Connecting a hosted MongoDB database

Use a dedicated Atlas database user scoped to the intended database. Allow network access from the backend host. Put the full connection URI, including the database name, into MONGODB_URI in the backend host's private environment settings. Keep credentials out of frontend files, chat and Git. Deploy the backend, run the migration and open its /api/health endpoint. It now pings MongoDB and reports database connected only after a successful response. Check SMTP separately. Do not use the local Compose configuration to deploy to Atlas.
